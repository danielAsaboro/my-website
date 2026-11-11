"use client";

import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { scene as store } from "@/lib/scene-store";

export type DeskProps = {
  thumb: string | null;
  episodes: number;
  repos: string[];
  headline: string;
  tier: "full" | "lite" | "still";
};

const NIGHT = "#0a0908";
const SHEET = "#f3ecdd";
const RED = "#e0432b";
const PLASTIC = "#151515";
const PLASTIC_2 = "#222120";

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; ox: number; oy: number; back: number };
// ox / oy slide the picture sideways or up (as a fraction of the screen) to leave room for the text.
// back: how far the camera steps back on a phone, where the frame is much narrower.
const shot = (pos: THREE.Vector3Tuple, look: THREE.Vector3Tuple, ox = 0, oy = 0, back = 1.55): Shot => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), ox, oy, back });

// One camera position per page section, in page order.
const SHOTS: Shot[] = [
  shot([1.4, 3.3, 10.6], [-0.1, 1.0, -0.6], 0, 0.15, 1.12), // whole desk, name underneath
  shot([1.7, 1.75, 4.4], [0, 1.42, -1.5], 0.2), // monitor, text left
  shot([-1.9, 1.7, 3.3], [-3.3, 0.6, -1.0], 0.2), // tapes, text left
  shot([3.6, 3.6, 4.2], [3.0, 0.05, 0.9], -0.2), // pages, text right
  shot([-1.6, 3.0, 5.6], [-2.9, 0.15, 1.75], 0.23), // cartridges, text left
  shot([5.6, 2.0, 3.2], [3.3, 0.75, -1.2], -0.2), // camera and mug, text right
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
// Where the camera is focused right now; depth of field reads it.
const focus = new THREE.Vector3().copy(SHOTS[0].look);

function Rig({ still }: { still: boolean }) {
  const { camera, size, invalidate } = useThree();
  const pos = useRef(SHOTS[0].pos.clone());
  const look = useRef(SHOTS[0].look.clone());
  const target = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const offset = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const portrait = size.width < 768;

  useEffect(() => {
    store.invalidate = invalidate;
    return () => {
      store.invalidate = () => {};
    };
  }, [invalidate]);

  useFrame((_, delta) => {
    const { pos: targetPos, look: targetLook } = target.current;
    const p = still ? 0 : Math.min(SHOTS.length - 1, Math.max(0, store.progress));
    const i = Math.min(SHOTS.length - 2, Math.floor(p));
    const t = smooth(clamp01((p - i - 0.15) / 0.7));
    targetPos.lerpVectors(SHOTS[i].pos, SHOTS[i + 1].pos, t);
    targetLook.lerpVectors(SHOTS[i].look, SHOTS[i + 1].look, t);
    const ox = portrait ? 0 : SHOTS[i].ox + (SHOTS[i + 1].ox - SHOTS[i].ox) * t;
    const oy = portrait ? 0.2 : SHOTS[i].oy + (SHOTS[i + 1].oy - SHOTS[i].oy) * t;
    targetPos.sub(targetLook).multiplyScalar(portrait ? SHOTS[i].back + (SHOTS[i + 1].back - SHOTS[i].back) * t : 1).add(targetLook);
    if (!still) {
      targetPos.x += store.pointerX * 0.35;
      targetPos.y -= store.pointerY * 0.18;
    }
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 3);
    pos.current.lerp(targetPos, k);
    look.current.lerp(targetLook, k);
    focus.copy(look.current);
    const o = offset.current;
    o.x += (ox - o.x) * k;
    o.y += (oy - o.y) * k;
    if (o.w !== size.width || o.h !== size.height || Math.abs(ox - o.x) > 1e-4 || Math.abs(oy - o.y) > 1e-4) {
      o.w = size.width;
      o.h = size.height;
      (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, -size.width * o.x, size.height * o.y, size.width, size.height);
      invalidate();
    }
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
    if (pos.current.distanceToSquared(targetPos) > 1e-5 || look.current.distanceToSquared(targetLook) > 1e-5) invalidate();
  });

  return null;
}

/* ---------- textures drawn in code, so nothing extra is downloaded ---------- */

type Fonts = { serif: string; display: string };

function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, fonts: Fonts) => void, w: number, h: number, key: string) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  });
  useEffect(() => {
    let alive = true;
    let made: THREE.CanvasTexture | null = null;
    document.fonts.ready.then(() => {
      if (!alive) return;
      const css = getComputedStyle(document.documentElement);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      drawRef.current(ctx, w, h, {
        serif: `${css.getPropertyValue("--font-libre-baskerville").trim() || "Georgia"}, Georgia, serif`,
        display: `${css.getPropertyValue("--font-bricolage").trim() || "Helvetica"}, Helvetica, sans-serif`,
      });
      made = new THREE.CanvasTexture(canvas);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 8;
      setTexture(made);
      invalidate();
    });
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [w, h, key, invalidate]);
  return texture;
}

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function drawWood(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = rand(7);
  ctx.fillStyle = "#3a2416";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? "96,60,34" : "20,11,6"},${0.08 + r() * 0.14})`;
    ctx.fillRect(0, r() * h, w, 10 + r() * 60);
  }
  for (let i = 0; i < 900; i++) {
    const y = r() * h;
    const amp = 2 + r() * 7;
    const phase = r() * 6;
    ctx.strokeStyle = `rgba(${r() > 0.45 ? "14,8,4" : "150,100,60"},${0.05 + r() * 0.16})`;
    ctx.lineWidth = 0.5 + r() * 1.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 190 + phase) * amp);
    ctx.stroke();
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[\s.,;:]+\S*$/, "")}…`;
  }
  return lines;
}

function useScreenTexture(src: string | null) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader().load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      loaded = tex;
      if (alive) {
        setTexture(tex);
        invalidate();
      } else tex.dispose();
    });
    return () => {
      alive = false;
      loaded?.dispose();
    };
  }, [src, invalidate]);
  return texture;
}

/* ---------- small helpers ---------- */

const UP = new THREE.Vector3(0, 1, 0);

// A rod between two points.
function Rod({ a, b, r = 0.04, children }: { a: THREE.Vector3Tuple; b: THREE.Vector3Tuple; r?: number; children: React.ReactNode }) {
  const va = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(va);
  const len = dir.length();
  const mid = va.addScaledVector(dir, 0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  return (
    <mesh castShadow position={mid} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 20]} />
      {children}
    </mesh>
  );
}

const Aluminium = () => <meshStandardMaterial color="#b9bcc0" metalness={1} roughness={0.32} />;
const DarkMetal = () => <meshStandardMaterial color="#26272a" metalness={0.9} roughness={0.38} />;
const Gloss = ({ color = PLASTIC }: { color?: string }) => <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />;
const Matte = ({ color = PLASTIC }: { color?: string }) => <meshStandardMaterial color={color} roughness={0.72} />;
const Printed = ({ map }: { map: THREE.Texture | null }) => <meshStandardMaterial key={map ? "printed" : "blank"} map={map ?? undefined} color={map ? "#ffffff" : SHEET} roughness={0.88} />;

/* ---------- the desk ---------- */

function Desk({ lite }: { lite: boolean }) {
  const wood = useCanvasTexture(drawWood, 2048, 1024, "wood");
  return (
    <group>
      <RoundedBox args={[17, 0.22, 8]} radius={0.05} smoothness={4} position={[0, -0.11, 0.2]} receiveShadow castShadow>
        <meshPhysicalMaterial key={wood ? "wood" : "plain"} map={wood ?? undefined} color={wood ? "#ffffff" : "#3a2416"} roughness={0.42} clearcoat={lite ? 0 : 0.35} clearcoatRoughness={0.35} />
      </RoundedBox>
      {/* the wall the desk stands against */}
      <mesh position={[0, 4, -3.95]} receiveShadow>
        <planeGeometry args={[60, 16]} />
        <meshStandardMaterial color="#2b2622" roughness={0.94} />
      </mesh>
      {/* felt mat under the keyboard and monitor */}
      <RoundedBox args={[5.6, 0.03, 3.5]} radius={0.014} smoothness={3} position={[0, 0.015, -0.35]} receiveShadow>
        <meshStandardMaterial color="#17181a" roughness={0.96} />
      </RoundedBox>
    </group>
  );
}

function Monitor({ thumb }: { thumb: string | null }) {
  const texture = useScreenTexture(thumb);
  return (
    <group position={[0, 0.03, -1.5]}>
      <RoundedBox args={[1.5, 0.05, 0.95]} radius={0.022} smoothness={4} position={[0, 0.025, 0.02]} castShadow receiveShadow>
        <Aluminium />
      </RoundedBox>
      <RoundedBox args={[0.34, 1.05, 0.07]} radius={0.03} smoothness={4} position={[0, 0.55, -0.16]} rotation={[0.1, 0, 0]} castShadow>
        <Aluminium />
      </RoundedBox>
      <group position={[0, 1.5, 0.02]} rotation={[-0.045, 0, 0]}>
        <RoundedBox args={[3.5, 2.04, 0.09]} radius={0.04} smoothness={5} castShadow>
          <meshStandardMaterial color="#1b1c1e" metalness={0.85} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0452]}>
          <planeGeometry args={[3.44, 1.98]} />
          <meshStandardMaterial color="#050505" roughness={0.2} />
        </mesh>
        {/* the picture, lit from within */}
        <mesh position={[0, 0.012, 0.0462]}>
          <planeGeometry args={[3.38, 1.9013]} />
          <meshBasicMaterial key={texture ? "on" : "off"} map={texture ?? undefined} color={texture ? "#ffffff" : "#0a0a0c"} toneMapped={false} />
        </mesh>
        {/* front glass: catches reflections of the room */}
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[3.44, 1.98]} />
          <meshPhysicalMaterial color="#000000" transparent opacity={0.16} roughness={0.06} clearcoat={1} clearcoatRoughness={0.04} />
        </mesh>
        <pointLight position={[0, 0, 0.9]} color="#dfe7ff" intensity={5} distance={6} decay={2} />
      </group>
    </group>
  );
}

const KEY_ROWS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [1.25, 1.25, 1.25, 6, 1.25, 1.25, 1.25, 1],
];
const KEY_COUNT = KEY_ROWS.reduce((n, row) => n + row.length, 0);

function Keyboard() {
  const keys = useRef<THREE.InstancedMesh>(null!);
  const unit = 0.132;
  const geometry = useMemo(() => new RoundedBoxGeometry(0.116, 0.05, 0.116, 3, 0.016), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    let n = 0;
    KEY_ROWS.forEach((row, r) => {
      const total = row.reduce((a, b) => a + b, 0);
      let x = (-total * unit) / 2;
      row.forEach((w, i) => {
        p.set(x + (w * unit) / 2, 0.095, (r - 2) * unit);
        s.set((w * unit - 0.016) / 0.116, 1, 1);
        keys.current.setMatrixAt(n, m.compose(p, q, s));
        keys.current.setColorAt(n, c.set(r === 2 && i === row.length - 1 ? RED : r === 0 && i === 0 ? "#b9b4a8" : "#232325"));
        x += w * unit;
        n++;
      });
    });
    keys.current.instanceMatrix.needsUpdate = true;
    if (keys.current.instanceColor) keys.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group position={[0, 0.03, 0.45]} rotation={[0.045, 0, 0]}>
      <RoundedBox args={[2.1, 0.09, 0.78]} radius={0.035} smoothness={4} position={[0, 0.045, 0]} castShadow receiveShadow>
        <Aluminium />
      </RoundedBox>
      <instancedMesh ref={keys} args={[geometry, undefined, KEY_COUNT]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

function TapeLabel({ n }: { n: number }) {
  const texture = useCanvasTexture(
    (ctx, w, h, f) => {
      ctx.fillStyle = SHEET;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = RED;
      ctx.fillRect(0, 0, w, 150);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = `800 96px ${f.display}`;
      ctx.fillText(String(n).padStart(2, "0"), w / 2, 110);
      ctx.save();
      ctx.translate(w / 2 + 16, h - 30);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#161514";
      ctx.textAlign = "left";
      ctx.font = `800 46px ${f.display}`;
      ctx.fillText("BRING AI HOME", 0, 0);
      ctx.restore();
    },
    144,
    640,
    `tape-${n}`,
  );
  return (
    <mesh position={[0, 0.56, 0.3712]}>
      <planeGeometry args={[0.135, 0.6]} />
      <Printed map={texture} />
    </mesh>
  );
}

// A standing row of video tapes: one per episode of the series.
function Tapes({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null!);
  const invalidate = useThree((s) => s.invalidate);
  const step = 0.205;
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 10);
    let moving = false;
    group.current.children.forEach((child, i) => {
      const on = store.hoverKind === "tape" && store.hoverIndex === i;
      const ty = on ? 0.3 : 0;
      const tz = on ? 0.22 : 0;
      child.position.y += (ty - child.position.y) * k;
      child.position.z += (tz - child.position.z) * k;
      if (Math.abs(ty - child.position.y) > 1e-3) moving = true;
    });
    if (moving) invalidate();
  });
  return (
    <group position={[-3.3 - ((count - 1) * step) / 2, 0, -1.0]} rotation={[0, 0.28, 0]}>
      <RoundedBox args={[0.16, 0.9, 0.7]} radius={0.02} smoothness={3} position={[-0.21, 0.45, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#8a8d92" metalness={1} roughness={0.4} />
      </RoundedBox>
      <group ref={group}>
        {Array.from({ length: count }, (_, i) => (
          <group key={i} position={[i * step, 0, 0]}>
            <group rotation={[0, 0, i === count - 1 ? -0.15 : 0]} position={[i === count - 1 ? 0.05 : 0, 0, 0]}>
              <RoundedBox args={[0.18, 1.08, 0.74]} radius={0.018} smoothness={3} position={[0, 0.54, 0]} castShadow receiveShadow>
                <Gloss color={i % 2 ? PLASTIC_2 : PLASTIC} />
              </RoundedBox>
              <TapeLabel n={i + 1} />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

const SHEETS = Array.from({ length: 12 }, (_, i) => ({ rot: Math.sin(i * 12.9898) * 0.1, x: Math.sin(i * 4.1) * 0.05, z: Math.cos(i * 7.3) * 0.05 }));

// A loose stack of pages; the top sheet carries the newest headline.
function Pages({ headline }: { headline: string }) {
  const texture = useCanvasTexture(
    (ctx, w, h, f) => {
      ctx.fillStyle = SHEET;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#161514";
      ctx.textAlign = "center";
      ctx.font = `700 100px ${f.serif}`;
      ctx.fillText("The Daniel Post", w / 2, 150);
      ctx.fillRect(64, 188, w - 128, 6);
      ctx.fillRect(64, 204, w - 128, 2);
      ctx.textAlign = "left";
      ctx.font = `700 82px ${f.serif}`;
      const lines = wrap(ctx, headline || "Field notes", w - 128, 4);
      lines.forEach((l, i) => ctx.fillText(l, 64, 320 + i * 94));
      let y = 320 + lines.length * 94 - 30;
      ctx.fillRect(64, y, w - 128, 2);
      y += 46;
      ctx.fillStyle = "#b3ab9a";
      const colW = (w - 128 - 48) / 2;
      for (let c = 0; c < 2; c++) {
        for (let yy = y, n = 0; yy < h - 80; yy += 25, n++) ctx.fillRect(64 + c * (colW + 48), yy, n % 7 === 6 ? colW * 0.55 : colW, 9);
      }
    },
    1024,
    1344,
    headline,
  );
  const top = SHEETS.length * 0.009;
  return (
    <group position={[3.0, 0, 0.9]} rotation={[0, -0.22, 0]}>
      {SHEETS.map((s, i) => (
        <mesh key={i} castShadow receiveShadow position={[s.x, 0.0045 + i * 0.009, s.z]} rotation={[0, s.rot, 0]}>
          <boxGeometry args={[1.62, 0.008, 2.12]} />
          <meshStandardMaterial color={i % 3 === 1 ? "#e6dfd0" : SHEET} roughness={0.92} />
        </mesh>
      ))}
      <mesh receiveShadow position={[0, top + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[1.62, 2.126]} />
        <Printed map={texture} />
      </mesh>
      {/* pen */}
      <group position={[0.92, top + 0.034, 0.35]} rotation={[Math.PI / 2, 0, 0.5]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.03, 0.03, 1.05, 24]} />
          <Gloss color={RED} />
        </mesh>
        <mesh castShadow position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.03, 0.006, 0.16, 24]} />
          <Aluminium />
        </mesh>
        <mesh position={[0, 0.54, 0]}>
          <cylinderGeometry args={[0.031, 0.031, 0.05, 24]} />
          <Aluminium />
        </mesh>
      </group>
    </group>
  );
}

function CartridgeLabel({ name, inverse }: { name: string; inverse: boolean }) {
  const texture = useCanvasTexture(
    (ctx, w, h, f) => {
      ctx.fillStyle = SHEET;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = inverse ? "#161514" : RED;
      ctx.fillRect(0, 0, w, 70);
      ctx.fillStyle = "#161514";
      let size = 96;
      do {
        ctx.font = `800 ${size}px ${f.display}`;
        size -= 4;
      } while (ctx.measureText(name).width > w - 64 && size > 36);
      ctx.fillText(name, 32, 210);
      ctx.fillStyle = "#8d8676";
      ctx.font = `600 34px ${f.display}`;
      ctx.fillText("github.com/danielAsaboro", 32, h - 44);
    },
    640,
    400,
    `${name}-${inverse}`,
  );
  return (
    <mesh position={[0, 0.2015, -0.14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[0.64, 0.4]} />
      <Printed map={texture} />
    </mesh>
  );
}

// Flat cartridges, one per repo, labelled with its name.
function Cartridges({ repos }: { repos: string[] }) {
  const group = useRef<THREE.Group>(null!);
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 10);
    let moving = false;
    group.current.children.forEach((child, i) => {
      const on = store.hoverKind === "cartridge" && store.hoverIndex === i;
      const ty = on ? 0.34 : 0;
      const tr = on ? -0.3 : 0;
      child.position.y += (ty - child.position.y) * k;
      child.rotation.x += (tr - child.rotation.x) * k;
      if (Math.abs(ty - child.position.y) > 1e-3) moving = true;
    });
    if (moving) invalidate();
  });
  return (
    <group ref={group} position={[-3.75, 0, 1.2]} rotation={[0, 0.22, 0]}>
      {repos.map((name, i) => (
        <group key={name} position={[(i % 3) * 0.92, 0, Math.floor(i / 3) * 1.14]}>
          <group rotation={[0, Math.sin(i * 5.7) * 0.09, 0]}>
            <RoundedBox args={[0.8, 0.2, 1.02]} radius={0.035} smoothness={4} position={[0, 0.1, 0]} castShadow receiveShadow>
              <Gloss color={i === 1 ? RED : i % 2 ? PLASTIC_2 : PLASTIC} />
            </RoundedBox>
            <CartridgeLabel name={name} inverse={i === 1} />
            {/* contacts */}
            <mesh position={[0, 0.2012, 0.36]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.5, 0.11]} />
              <meshStandardMaterial color="#c9a24a" metalness={1} roughness={0.3} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

const LEGS = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

function Camera() {
  return (
    <group position={[2.85, 0, -1.75]} rotation={[0, -0.5, 0]}>
      {LEGS.map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh castShadow position={[0, 0.47, 0.2]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.016, 1.04, 14]} />
            <DarkMetal />
          </mesh>
          <mesh position={[0, 0.02, 0.4]}>
            <sphereGeometry args={[0.03, 12, 8]} />
            <Matte />
          </mesh>
        </group>
      ))}
      <mesh castShadow position={[0, 1.0, 0]}>
        <sphereGeometry args={[0.075, 20, 14]} />
        <DarkMetal />
      </mesh>
      <group position={[0, 1.3, 0]}>
        <RoundedBox args={[0.78, 0.46, 0.34]} radius={0.05} smoothness={4} castShadow>
          <Matte color="#161616" />
        </RoundedBox>
        {/* grip, viewfinder hump, dial */}
        <RoundedBox args={[0.18, 0.44, 0.16]} radius={0.05} smoothness={4} position={[-0.32, -0.005, 0.2]} castShadow>
          <Matte color="#111111" />
        </RoundedBox>
        <RoundedBox args={[0.26, 0.14, 0.3]} radius={0.04} smoothness={4} position={[0.06, 0.28, 0]} castShadow>
          <Matte color="#161616" />
        </RoundedBox>
        <mesh castShadow position={[0.3, 0.26, 0.02]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 24]} />
          <Aluminium />
        </mesh>
        {/* lens */}
        <group position={[0.06, -0.01, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.19, 0.2, 0.1, 40]} />
            <Aluminium />
          </mesh>
          <mesh castShadow position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.175, 0.19, 0.26, 40]} />
            <Matte color="#101010" />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.182, 0.182, 0.035, 40]} />
            <meshStandardMaterial color={RED} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.3, 0]} scale={[1, 0.35, 1]}>
            <sphereGeometry args={[0.15, 32, 20]} />
            <meshPhysicalMaterial color="#0b1020" roughness={0.02} metalness={0.2} clearcoat={1} clearcoatRoughness={0} iridescence={1} iridescenceIOR={1.6} />
          </mesh>
        </group>
        <mesh position={[0.3, 0.12, 0.172]}>
          <circleGeometry args={[0.022, 16]} />
          <meshBasicMaterial color="#ff4a2e" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

const MUG_PROFILE = [
  [0, 0],
  [0.22, 0],
  [0.245, 0.02],
  [0.27, 0.56],
  [0.275, 0.6],
  [0.262, 0.612],
  [0.25, 0.6],
  [0.235, 0.08],
  [0, 0.06],
].map(([x, y]) => new THREE.Vector2(x, y));

function Mug() {
  return (
    <group position={[4.05, 0, -0.6]}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[MUG_PROFILE, 56]} />
        <meshPhysicalMaterial color="#efe9de" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.247, 48]} />
        <meshPhysicalMaterial color="#1c0f08" roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh castShadow position={[0.3, 0.31, 0]} scale={[1, 1.15, 1]}>
        <torusGeometry args={[0.14, 0.036, 16, 36]} />
        <meshPhysicalMaterial color="#efe9de" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
    </group>
  );
}

function Microphone() {
  return (
    <group position={[1.95, 0, 0.05]} rotation={[0, -0.35, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.3, 0.32, 0.06, 48]} />
        <DarkMetal />
      </mesh>
      <Rod a={[0, 0.05, 0]} b={[0, 0.62, 0]} r={0.022}>
        <DarkMetal />
      </Rod>
      <group position={[0, 0.9, 0]} rotation={[0.3, 0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.13, 0.34, 10, 28]} />
          <meshStandardMaterial color="#1a1b1d" metalness={0.9} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.134, 0.134, 0.26, 28, 6, true]} />
          <meshStandardMaterial color="#8f9296" metalness={1} roughness={0.55} wireframe />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.03, 28]} />
          <meshStandardMaterial color={RED} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

const LAMP_HEAD = new THREE.Vector3(-2.5, 4.0, -0.9);
const LAMP_AIM = new THREE.Vector3(0.4, 0, 0.2);
const LAMP_QUAT = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), LAMP_AIM.clone().sub(LAMP_HEAD).normalize());

// The lamp is the key light: its head sits where the spot light does.
function Lamp({ mapSize, still }: { mapSize: number; still: boolean }) {
  const cur = useRef({ x: 0, y: 0 });
  const invalidate = useThree((s) => s.invalidate);
  const [aim] = useState(() => {
    const o = new THREE.Object3D();
    o.position.copy(LAMP_AIM);
    return o;
  });

  useFrame((_, delta) => {
    const tx = still ? 0 : store.pointerX;
    const ty = still ? 0 : store.pointerY;
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 2.4);
    cur.current.x += (tx - cur.current.x) * k;
    cur.current.y += (ty - cur.current.y) * k;
    // The pointer nudges where the lamp points, so the shadows lean with it.
    aim.position.set(LAMP_AIM.x + cur.current.x * 2.2, 0, LAMP_AIM.z + cur.current.y * 1.4);
    if (Math.abs(tx - cur.current.x) > 1e-3 || Math.abs(ty - cur.current.y) > 1e-3) invalidate();
  });

  return (
    <group>
      <mesh castShadow receiveShadow position={[-5.6, 0.04, -2.5]}>
        <cylinderGeometry args={[0.42, 0.46, 0.08, 48]} />
        <DarkMetal />
      </mesh>
      <Rod a={[-5.6, 0.06, -2.5]} b={[-5.3, 3.3, -2.2]} r={0.035}>
        <DarkMetal />
      </Rod>
      <Rod a={[-5.3, 3.3, -2.2]} b={[-2.7, 4.25, -1.0]} r={0.035}>
        <DarkMetal />
      </Rod>
      <mesh position={[-5.3, 3.3, -2.2]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <Aluminium />
      </mesh>
      <group position={LAMP_HEAD} quaternion={LAMP_QUAT}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.12, 0.34, 0.42, 40, 1, true]} />
          <meshStandardMaterial color="#1c1d1f" metalness={0.9} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.3, 32]} />
          <meshBasicMaterial color="#ffe2b0" toneMapped={false} />
        </mesh>
      </group>
      <primitive object={aim} />
      <spotLight
        position={LAMP_HEAD}
        target={aim}
        castShadow
        color="#ffd9a8"
        intensity={420}
        angle={0.95}
        penumbra={0.85}
        decay={1.7}
        distance={22}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={7}
        shadow-blurSamples={16}
      />
    </group>
  );
}

export default function DeskScene({ thumb, episodes, repos, headline, tier }: DeskProps) {
  const still = tier === "still";
  const lite = tier === "lite";
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={lite ? [1, 1.5] : [1, 1.75]}
      camera={{ fov: 32, near: 0.1, far: 80, position: SHOTS[0].pos.toArray() }}
      gl={{ antialias: lite, alpha: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 16, 40]} />

      {/* Reflections come from a small studio built out of light panels; no image file is loaded. */}
      <Environment resolution={lite ? 128 : 256} frames={1} environmentIntensity={0.9}>
        <Lightformer form="rect" intensity={2.2} color="#ffd7a6" position={[-6, 5, 1]} scale={[5, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#bcd0ff" position={[7, 3, 3]} scale={[4, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#ffffff" position={[0, 7, -3]} scale={[10, 3, 1]} target={[0, 0, 0]} />
      </Environment>
      <hemisphereLight args={["#56607a", "#2a1c10", 1.1]} />
      <directionalLight position={[5, 4, 7]} intensity={1.0} color="#c9d6ff" />
      {/* rim light from behind, so dark objects separate from the dark wall */}
      <directionalLight position={[5, 6, -7]} intensity={1.6} color="#9fb6ff" />
      <pointLight position={[-1.5, 2.6, -3.2]} intensity={26} distance={12} decay={2} color="#ffb877" />

      <Lamp mapSize={lite ? 1024 : 2048} still={still} />
      <Rig still={still} />

      <Desk lite={lite} />
      <Monitor thumb={thumb} />
      <Keyboard />
      <Tapes count={episodes} />
      <Pages headline={headline} />
      <Cartridges repos={repos} />
      <Camera />
      <Mug />
      <Microphone />

      {tier === "full" ? (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <DepthOfField target={focus} worldFocusRange={4.5} bokehScale={2.2} resolutionScale={1} />
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.1} intensity={0.22} />
          <Vignette eskil={false} offset={0.22} darkness={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}
