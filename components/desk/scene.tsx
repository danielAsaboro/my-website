"use client";

import { Environment, useGLTF, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { scene as store } from "@/lib/scene-store";

export type DeskProps = {
  thumb: string | null;
  title: string;
  headline: string;
  episodes: string[];
  repos: string[];
  tier: "full" | "lite" | "still";
};

const NIGHT = "#0a0908";
const TOP = 1.06; // standing height of the desk surface, in metres
const RED = "#e0432b";

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; ox: number; oy: number; back: number };
// ox / oy slide the picture sideways or up (as a fraction of the screen) to leave room for the text.
// back: how far the camera steps back on a phone, where the frame is much narrower.
const shot = (pos: THREE.Vector3Tuple, look: THREE.Vector3Tuple, ox = 0, oy = 0, back = 1.55): Shot => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), ox, oy, back });

// One camera position per page section, in page order. Units are metres.
const SHOTS: Shot[] = [
  shot([0.45, 1.62, 3.15], [0.3, 1.25, -0.3], 0, 0.1, 1.15), // the whole studio
  shot([1.05, 1.62, 1.0], [1.55, 1.48, -0.6], 0.2), // the shelves
  shot([-1.3, 1.42, 0.8], [-0.52, 1.14, 0.02], -0.2), // laptop, from the side
  shot([1.0, 1.32, 0.85], [0.6, 1.13, 0.12], -0.2), // camera and microphone
  shot([0.12, 1.42, 1.55], [0.02, 1.3, -0.2], 0, 0.17, 1.2), // the monitor
  shot([0.62, 1.36, 0.95], [0.2, 1.29, -0.2], 0, 0.17, 1.3), // the episode list on the monitor
  shot([0.56, 1.7, 0.75], [0.54, 1.07, 0.18], 0, 0.2), // notebook from above
  shot([-0.3, 1.32, 0.85], [-0.52, 1.17, 0.0], 0, 0.18), // laptop screen
  shot([-1.7, 1.95, 2.7], [0.25, 1.15, -0.2], -0.18, 0, 1.3), // pulling away
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
// Where the camera is focused right now; depth of field reads it.
const focus = new THREE.Vector3().copy(SHOTS[0].look);

function Rig({ still, drift }: { still: boolean; drift: boolean }) {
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
    if (drift) {
      // a slow handheld sway, so the room never sits completely frozen
      const now = performance.now() / 1000;
      targetPos.x += Math.sin(now * 0.31) * 0.018;
      targetPos.y += Math.sin(now * 0.23 + 1.3) * 0.01;
    }
    if (!still) {
      targetPos.x += store.pointerX * 0.06;
      targetPos.y -= store.pointerY * 0.03;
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
    if (drift || pos.current.distanceToSquared(targetPos) > 1e-5 || look.current.distanceToSquared(targetLook) > 1e-5) invalidate();
  });

  return null;
}

/* ---------- textures drawn in code, so nothing extra is downloaded ---------- */

type Fonts = { serif: string; display: string };

function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, fonts: Fonts) => void, w: number, h: number, key: string, flipY = true) {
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
      made.flipY = flipY;
      setTexture(made);
      invalidate();
    });
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [w, h, key, flipY, invalidate]);
  return texture;
}

/* ---------- materials ---------- */

const Aluminium = ({ color = "#c9ccd0" }: { color?: string }) => <meshStandardMaterial color={color} metalness={1} roughness={0.36} />;
const Steel = () => <meshStandardMaterial color="#141516" metalness={0.75} roughness={0.5} />;
const Plastic = ({ color = "#111112", roughness = 0.45 }: { color?: string; roughness?: number }) => <meshStandardMaterial color={color} roughness={roughness} />;

function useSurface(name: string, repeat: number) {
  const maps = useTexture({ map: `/textures/${name}_diff.webp`, normalMap: `/textures/${name}_nor.webp`, roughnessMap: `/textures/${name}_rough.webp` });
  return useMemo(() => {
    const out = { map: maps.map.clone(), normalMap: maps.normalMap.clone(), roughnessMap: maps.roughnessMap.clone() };
    Object.values(out).forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
    out.map.colorSpace = THREE.SRGBColorSpace;
    return out;
  }, [maps, repeat]);
}

// A flat slab with rounded corners and a soft edge, lying on the XZ plane with its base at y = 0.
function slabGeometry(w: number, d: number, t: number, r: number, bevel = 0.0015) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + d - r);
  shape.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  shape.lineTo(x + r, y + d);
  shape.quadraticCurveTo(x, y + d, x, y + d - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16 });
  g.translate(0, 0, bevel);
  g.rotateX(-Math.PI / 2);
  return g;
}

function Slab({ size, radius, bevel, children, ...props }: { size: [number, number, number]; radius: number; bevel?: number; children: React.ReactNode } & React.ComponentProps<"mesh">) {
  const geometry = useMemo(() => slabGeometry(size[0], size[1], size[2], radius, bevel), [size, radius, bevel]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...props}>
      {children}
    </mesh>
  );
}

/* ---------- scanned props (Poly Haven, CC0) ---------- */

const MODELS = "/models";

function Model({ name, ...props }: { name: string } & Omit<React.ComponentProps<"group">, "name">) {
  const { scene } = useGLTF(`${MODELS}/${name}.glb`, false, true);
  const [object] = useState(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return copy;
  });
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

/* ---------- the standing desk ---------- */

const DESK_W = 1.7;
const DESK_D = 0.78;

function Leg({ x }: { x: number }) {
  // Three telescoping stages, widest at the floor, the way a motorised frame is built.
  const stages: [number, number, number, number][] = [
    [0.085, 0.055, 0.03, 0.44],
    [0.074, 0.046, 0.4, 0.38],
    [0.063, 0.037, 0.74, TOP - 0.03 - 0.74 - 0.03],
  ];
  return (
    <group position={[x, 0, -0.02]}>
      <Slab size={[0.075, 0.7, 0.028]} radius={0.03} bevel={0.004}>
        <Steel />
      </Slab>
      {stages.map(([w, d, y, h], i) => (
        <mesh key={i} castShadow receiveShadow position={[0, y + h / 2, 0]}>
          <boxGeometry args={[d, h, w]} />
          <Steel />
        </mesh>
      ))}
      <mesh castShadow position={[0, TOP - 0.045, 0]}>
        <boxGeometry args={[0.09, 0.03, 0.58]} />
        <Steel />
      </mesh>
    </group>
  );
}

function StandingDesk() {
  const oak = useSurface("oak_veneer_01", 0.85);
  return (
    <group>
      <Slab size={[DESK_W, DESK_D, 0.03]} radius={0.03} bevel={0.004} position={[0, TOP - 0.03, 0]}>
        <meshStandardMaterial {...oak} roughness={0.7} />
      </Slab>
      <Leg x={-0.62} />
      <Leg x={0.62} />
      {/* frame rails and motor housing under the top */}
      {[-0.16, 0.14].map((z) => (
        <mesh key={z} castShadow position={[0, TOP - 0.05, z]}>
          <boxGeometry args={[1.24, 0.035, 0.04]} />
          <Steel />
        </mesh>
      ))}
      <mesh castShadow position={[0.1, TOP - 0.06, -0.01]}>
        <boxGeometry args={[0.36, 0.05, 0.11]} />
        <Plastic color="#18191a" roughness={0.6} />
      </mesh>
      {/* height controller on the front edge */}
      <group position={[0.58, TOP - 0.043, DESK_D / 2 - 0.012]}>
        <mesh castShadow>
          <boxGeometry args={[0.15, 0.022, 0.04]} />
          <Plastic color="#151617" roughness={0.5} />
        </mesh>
        <mesh position={[-0.035, 0, 0.0205]}>
          <planeGeometry args={[0.05, 0.013]} />
          <meshBasicMaterial color="#ff5a3c" toneMapped={false} />
        </mesh>
        {[0.012, 0.034, 0.056].map((x) => (
          <mesh key={x} position={[x, 0, 0.0205]}>
            <circleGeometry args={[0.006, 20]} />
            <Plastic color="#2a2b2d" roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* desk mat */}
      <Slab size={[0.86, 0.34, 0.003]} radius={0.012} bevel={0.001} position={[0.06, TOP, 0.16]}>
        <meshStandardMaterial color="#1b1c1e" roughness={0.92} />
      </Slab>
    </group>
  );
}

/* ---------- the curved monitor ---------- */

// The monitor shows a desktop: the latest video on the left, the series episodes on the right.
function useDesktopTexture(thumb: string | null, title: string, episodes: string[]) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!thumb) return;
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = thumb;
    return () => {
      img.onload = null;
    };
  }, [thumb]);
  return useCanvasTexture(
    (ctx, w, h, f) => {
      // The screen is the inside of a cylinder, so it is drawn mirrored.
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#15110f");
      bg.addColorStop(1, "#2a1712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,.07)";
      ctx.fillRect(0, 0, w, 46);
      ctx.fillStyle = "#f4efe6";
      ctx.font = `600 24px ${f.display}`;
      ctx.fillText("Daniel Asaboro", 28, 31);
      ctx.fillStyle = "rgba(244,239,230,.6)";
      ctx.fillText("Video    Series    Writing    Tools", 250, 31);

      const round = (x: number, y: number, ww: number, hh: number, r: number) => {
        ctx.beginPath();
        ctx.roundRect(x, y, ww, hh, r);
      };
      // video window
      const vx = 56;
      const vy = 96;
      const vw = 1560;
      const vh = 878;
      round(vx - 14, vy - 14, vw + 28, vh + 96, 26);
      ctx.fillStyle = "#0c0c0d";
      ctx.fill();
      ctx.save();
      round(vx, vy, vw, vh, 16);
      ctx.clip();
      if (image) ctx.drawImage(image, vx, vy, vw, vh);
      else {
        ctx.fillStyle = "#18181a";
        ctx.fillRect(vx, vy, vw, vh);
      }
      ctx.restore();
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(vx + 34, vy + vh + 40, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f4efe6";
      ctx.font = `700 32px ${f.display}`;
      ctx.fillText(title.length > 70 ? `${title.slice(0, 68)}…` : title, vx + 72, vy + vh + 52);

      // series panel
      const px = 1680;
      round(px, 82, w - px - 42, h - 124, 26);
      ctx.fillStyle = "rgba(255,255,255,.07)";
      ctx.fill();
      ctx.fillStyle = "#f4efe6";
      ctx.font = `800 50px ${f.display}`;
      ctx.fillText("Bring AI Home", px + 36, 158);
      ctx.font = `500 29px ${f.display}`;
      episodes.slice(0, 12).forEach((e, i) => {
        const y = 226 + i * 66;
        ctx.fillStyle = "rgba(255,255,255,.08)";
        ctx.fillRect(px + 36, y + 22, w - px - 114, 2);
        ctx.fillStyle = RED;
        ctx.fillText(String(i + 1).padStart(2, "0"), px + 36, y);
        ctx.fillStyle = "rgba(244,239,230,.92)";
        ctx.fillText(e.length > 44 ? `${e.slice(0, 42)}…` : e, px + 96, y);
      });
    },
    2560,
    1080,
    `${title}|${episodes.join("|")}|${image?.src ?? ""}`,
  );
}

const MON_R = 1.25; // 34-inch panels curve at around this radius
const MON_W = 0.82;
const MON_H = 0.346;
const MON_Z = -0.2;

function Monitor({ thumb, title, episodes }: { thumb: string | null; title: string; episodes: string[] }) {
  const texture = useDesktopTexture(thumb, title, episodes);
  const arc = MON_W / MON_R;
  const start = Math.PI - arc / 2;
  const pad = 0.012 / MON_R;
  const cy = TOP + 0.13 + MON_H / 2;
  return (
    <group position={[0.02, 0, 0]}>
      {/* stand */}
      <Slab size={[0.26, 0.2, 0.008]} radius={0.02} bevel={0.002} position={[0, TOP, MON_Z - 0.05]}>
        <Aluminium />
      </Slab>
      <mesh castShadow position={[0, TOP + 0.17, MON_Z - 0.075]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[0.07, 0.34, 0.018]} />
        <Aluminium />
      </mesh>
      <mesh castShadow position={[0, cy - 0.02, MON_Z - 0.045]}>
        <boxGeometry args={[0.11, 0.11, 0.05]} />
        <Plastic color="#1a1b1c" />
      </mesh>
      {/* the panel is a slice of a cylinder whose centre sits in front of the screen */}
      <group position={[0, cy, MON_Z + MON_R]}>
        <mesh castShadow>
          <cylinderGeometry args={[MON_R + 0.02, MON_R + 0.02, MON_H + 0.024, 64, 1, true, start - pad, arc + pad * 2]} />
          <Plastic color="#151617" roughness={0.55} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[MON_R + 0.0005, MON_R + 0.0005, MON_H + 0.024, 64, 1, true, start - pad, arc + pad * 2]} />
          <meshStandardMaterial color="#050506" roughness={0.25} side={THREE.BackSide} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[MON_R, MON_R, MON_H, 64, 1, true, start, arc]} />
          <meshBasicMaterial key={texture ? "on" : "off"} map={texture ?? undefined} color={texture ? "#ffffff" : "#08080a"} side={THREE.BackSide} toneMapped={false} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[0, (s * (MON_H + 0.024)) / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[MON_R, MON_R + 0.02, 64, 1, Math.PI / 2 - arc / 2 - pad, arc + pad * 2]} />
            <meshStandardMaterial color="#151617" roughness={0.55} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <pointLight position={[0, 0, -MON_R + 0.35]} color="#ffe9dc" intensity={0.5} distance={2.4} decay={2} />
      </group>
      {/* light bar clipped to the top of the panel */}
      <group position={[0, cy + MON_H / 2 + 0.026, MON_Z + 0.012]}>
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.011, 0.011, 0.46, 24]} />
          <Plastic color="#121213" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.009, 0.006]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.004, 0.004, 0.42, 12]} />
          <meshBasicMaterial color="#fff0d8" toneMapped={false} />
        </mesh>
        <mesh castShadow position={[0, -0.012, -0.03]}>
          <boxGeometry args={[0.05, 0.03, 0.05]} />
          <Plastic color="#121213" roughness={0.4} />
        </mesh>
        <pointLight position={[0, -0.06, 0.12]} color="#ffe6c2" intensity={0.35} distance={1.1} decay={2} />
      </group>
    </group>
  );
}

/* ---------- the laptop ---------- */

const KEY_ROWS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [1.25, 1.25, 1.25, 6, 1.25, 1.25, 1.25, 1],
];
const KEY_COUNT = KEY_ROWS.reduce((n, row) => n + row.length, 0);

function Keys({ unit, height, color, accent }: { unit: number; height: number; color: string; accent?: boolean }) {
  const keys = useRef<THREE.InstancedMesh>(null!);
  const cap = unit * 0.88;
  const geometry = useMemo(() => new RoundedBoxGeometry(cap, height, cap, 3, Math.min(height / 2.2, cap * 0.12)), [cap, height]);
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
        p.set(x + (w * unit) / 2, height / 2, (r - 2) * unit);
        s.set((w * unit - unit * 0.12) / cap, 1, 1);
        keys.current.setMatrixAt(n, m.compose(p, q, s));
        keys.current.setColorAt(n, c.set(accent && r === 0 && i === 0 ? RED : color));
        x += w * unit;
        n++;
      });
    });
    keys.current.instanceMatrix.needsUpdate = true;
    if (keys.current.instanceColor) keys.current.instanceColor.needsUpdate = true;
  }, [unit, height, cap, color, accent]);
  return (
    <instancedMesh ref={keys} args={[geometry, undefined, KEY_COUNT]} castShadow receiveShadow>
      <meshStandardMaterial roughness={0.55} />
    </instancedMesh>
  );
}

const LAP_W = 0.312;
const LAP_D = 0.221;

// An aluminium laptop. Its screen lists the newest repos, as a terminal would.
function Laptop({ repos }: { repos: string[] }) {
  const texture = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = "#0d0f12";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1a1d22";
      ctx.fillRect(0, 0, w, 64);
      ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(40 + i * 34, 32, 11, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.font = "500 40px ui-monospace, Menlo, monospace";
      ctx.fillStyle = "#8b93a1";
      ctx.fillText("~/danielAsaboro", w / 2 - 190, 46);
      ctx.fillStyle = "#7ee787";
      ctx.fillText("$ gh repo list --limit 6", 56, 150);
      repos.slice(0, 6).forEach((r, i) => {
        ctx.fillStyle = i === 0 ? "#ffffff" : "#c9d1d9";
        ctx.fillText(r, 56, 232 + i * 74);
        ctx.fillStyle = "#58a6ff";
        ctx.fillText("public", 900, 232 + i * 74);
      });
      ctx.fillStyle = "#7ee787";
      ctx.fillText("$", 56, 232 + Math.min(6, repos.length) * 74 + 20);
      ctx.fillRect(98, 232 + Math.min(6, repos.length) * 74 - 18, 24, 44);
    },
    1280,
    832,
    repos.join(","),
  );
  const lid = useMemo(() => {
    const g = slabGeometry(LAP_W, LAP_D, 0.0045, 0.011, 0.001);
    g.rotateX(Math.PI / 2); // stand it up: hinge edge at the bottom
    g.translate(0, LAP_D / 2, 0);
    return g;
  }, []);
  return (
    <group position={[-0.52, TOP, 0.04]} rotation={[0, 0.4, 0]}>
      <Slab size={[LAP_W, LAP_D, 0.011]} radius={0.011} bevel={0.0012}>
        <Aluminium />
      </Slab>
      {/* keyboard well, keys, trackpad */}
      <mesh position={[0, 0.01105, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.278, 0.102]} />
        <meshStandardMaterial color="#0b0b0c" roughness={0.7} />
      </mesh>
      <group position={[0, 0.0111, -0.03]}>
        <Keys unit={0.0188} height={0.0014} color="#161617" />
      </group>
      <mesh position={[0, 0.01108, 0.064]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.128, 0.08]} />
        <meshStandardMaterial color="#d3d6da" metalness={1} roughness={0.22} />
      </mesh>
      {/* lid, opened past upright */}
      <group position={[0, 0.011, -LAP_D / 2 + 0.004]} rotation={[-0.3, 0, 0]}>
        <mesh geometry={lid} castShadow>
          <Aluminium />
        </mesh>
        <mesh position={[0, LAP_D / 2, 0.0047]}>
          <planeGeometry args={[LAP_W - 0.006, LAP_D - 0.006]} />
          <meshStandardMaterial color="#030303" roughness={0.18} />
        </mesh>
        <mesh position={[0, LAP_D / 2 - 0.002, 0.0049]}>
          <planeGeometry args={[LAP_W - 0.018, LAP_D - 0.024]} />
          <meshBasicMaterial key={texture ? "on" : "off"} map={texture ?? undefined} color={texture ? "#ffffff" : "#08090b"} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.12, 0.2]} color="#cfe0ff" intensity={0.12} distance={1.2} decay={2} />
      </group>
    </group>
  );
}

/* ---------- smaller things on the desk ---------- */

function Keyboard() {
  return (
    <group position={[0.02, TOP + 0.003, 0.17]} rotation={[0.04, 0, 0]}>
      <Slab size={[0.29, 0.112, 0.008]} radius={0.008} bevel={0.0012}>
        <Aluminium />
      </Slab>
      <group position={[0, 0.008, 0]}>
        <Keys unit={0.0192} height={0.003} color="#f1f1f0" accent />
      </group>
    </group>
  );
}

function Mouse() {
  return (
    <mesh castShadow position={[0.3, TOP + 0.003 + 0.014, 0.18]} scale={[0.029, 0.016, 0.052]}>
      <sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
      <meshPhysicalMaterial color="#f3f3f2" roughness={0.3} clearcoat={0.6} clearcoatRoughness={0.3} />
    </mesh>
  );
}

const MUG_PROFILE = [
  [0, 0],
  [0.035, 0],
  [0.039, 0.003],
  [0.041, 0.09],
  [0.0415, 0.094],
  [0.0395, 0.0955],
  [0.038, 0.094],
  [0.036, 0.012],
  [0, 0.009],
].map(([x, y]) => new THREE.Vector2(x, y));

function Mug() {
  return (
    <group position={[0.4, TOP, 0.02]}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[MUG_PROFILE, 64]} />
        <meshPhysicalMaterial color="#1c1d1f" roughness={0.35} clearcoat={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.0375, 48]} />
        <meshPhysicalMaterial color="#1c0f08" roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh castShadow position={[0.046, 0.05, 0]} scale={[1, 1.2, 1]}>
        <torusGeometry args={[0.022, 0.0055, 16, 36]} />
        <meshPhysicalMaterial color="#1c1d1f" roughness={0.35} clearcoat={0.5} />
      </mesh>
    </group>
  );
}

// A broadcast microphone on a low stand.
function Microphone() {
  return (
    <group position={[0.74, TOP, -0.02]} rotation={[0, -0.5, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.062, 0.066, 0.012, 56]} />
        <Steel />
      </mesh>
      <mesh castShadow position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.13, 20]} />
        <Steel />
      </mesh>
      <group position={[0, 0.17, 0.01]} rotation={[0.5, 0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.027, 0.11, 12, 32]} />
          <meshStandardMaterial color="#1b1c1e" metalness={0.85} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.0278, 0.0278, 0.05, 40, 12, true]} />
          <meshStandardMaterial color="#9a9da1" metalness={1} roughness={0.5} wireframe />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.0282, 0.0282, 0.006, 40]} />
          <meshStandardMaterial color={RED} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- the shelves ---------- */

const SPINES = ["#e8e2d6", "#1d1e20", "#e0432b", "#c8b89a", "#2f4a43", "#f1ede4", "#3a3b3e", "#b9b4a8", "#22302c", "#d9cdb6"];

type Book = { x: number; t: number; h: number; d: number; color: string };

function shelfOfBooks(count: number, seed: number): Book[] {
  const out: Book[] = [];
  let x = 0;
  for (let i = 0; i < count; i++) {
    const n = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    const m = Math.abs(Math.sin((i + 1) * 4.1414 + seed * 9.17) * 9631.77) % 1;
    const t = 0.016 + n * 0.022;
    out.push({ x: x + t / 2, t, h: 0.185 + m * 0.07, d: 0.13 + n * 0.035, color: SPINES[(i * 3 + seed * 2 + Math.floor(n * 3)) % SPINES.length] });
    x += t + 0.0012;
  }
  return out;
}

// A run of books standing on a shelf, sized and coloured from a fixed sequence so it never changes between visits.
function Books({ count, seed, lean = false }: { count: number; seed: number; lean?: boolean }) {
  const books = useMemo(() => shelfOfBooks(count, seed), [count, seed]);
  return (
    <group>
      {books.map((b, i) => {
        const tilt = lean && i === count - 1 ? 0.2 : 0;
        return (
          <group key={i} position={[b.x + (tilt ? 0.02 : 0), 0, 0]} rotation={[0, 0, -tilt]}>
            <mesh castShadow receiveShadow position={[0, b.h / 2, 0]}>
              <boxGeometry args={[b.t, b.h, b.d]} />
              <meshStandardMaterial color={b.color} roughness={0.78} />
            </mesh>
            {/* the paper block shows on top and at the fore-edge */}
            <mesh position={[0, b.h / 2, -0.002]}>
              <boxGeometry args={[b.t - 0.004, b.h + 0.0005, b.d - 0.002]} />
              <meshStandardMaterial color="#efe8d8" roughness={0.95} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const SHELF_X = 1.62;
const SHELF_Z = -0.6;
const SHELF_W = 1.02;
const SHELF_YS = [1.02, 1.42, 1.82];

function Shelves() {
  const oak = useSurface("oak_veneer_01", 0.85);
  return (
    <group position={[SHELF_X, 0, SHELF_Z]}>
      {SHELF_YS.map((y) => (
        <group key={y} position={[0, y, 0]}>
          <Slab size={[SHELF_W, 0.25, 0.032]} radius={0.006} bevel={0.002} position={[0, -0.032, 0]}>
            <meshStandardMaterial {...oak} roughness={0.7} />
          </Slab>
          {/* light strip under the shelf above, washing the wall and the books */}
          <mesh position={[0, 0.355, -0.1]}>
            <boxGeometry args={[SHELF_W - 0.08, 0.004, 0.01]} />
            <meshBasicMaterial color="#ffd9a8" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.3, -0.04]} color="#ffcf99" intensity={0.22} distance={1.1} decay={2} />
        </group>
      ))}
      <group position={[-0.46, SHELF_YS[0], 0]}>
        <Books count={11} seed={1} lean />
      </group>
      <Model name="potted_plant_04" position={[0.3, SHELF_YS[0], 0.0]} />
      <group position={[-0.1, SHELF_YS[1], 0]}>
        <Books count={14} seed={2} />
      </group>
      <Model name="standing_picture_frame_01" position={[-0.3, SHELF_YS[1], 0.0]} rotation={[0, -Math.PI / 2 - 0.2, 0]} />
      <group position={[-0.46, SHELF_YS[2], 0]}>
        <Books count={9} seed={3} lean />
      </group>
      <Model name="ceramic_vase_03" position={[0.28, SHELF_YS[2], 0]} scale={0.6} />
      <Model name="Camera_01" position={[0.02, SHELF_YS[2], 0.02]} rotation={[0, -0.4, 0]} />
    </group>
  );
}

/* ---------- the room ---------- */

function Room() {
  const floor = useSurface("laminate_floor_02", 5);
  const wall = useSurface("painted_plaster_wall", 3);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial {...floor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.5, -0.76]} receiveShadow>
        <planeGeometry args={[14, 5]} />
        <meshStandardMaterial {...wall} color="#3d4a45" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.05, -0.752]}>
        <boxGeometry args={[14, 0.1, 0.014]} />
        <meshStandardMaterial color="#e9e4da" roughness={0.6} />
      </mesh>
    </group>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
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

// A framed front page of The Daniel Post on the wall, carrying the newest headline.
function FramedPrint({ headline }: { headline: string }) {
  const texture = useCanvasTexture(
    (ctx, w, h, f) => {
      ctx.fillStyle = "#f3ecdd";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#161514";
      ctx.textAlign = "center";
      ctx.font = `700 92px ${f.serif}`;
      ctx.fillText("The Daniel Post", w / 2, 150);
      ctx.fillRect(60, 186, w - 120, 6);
      ctx.fillRect(60, 202, w - 120, 2);
      ctx.textAlign = "left";
      ctx.font = `700 78px ${f.serif}`;
      const lines = wrapText(ctx, headline || "Field notes", w - 120, 4);
      lines.forEach((l, i) => ctx.fillText(l, 60, 318 + i * 90));
      let y = 318 + lines.length * 90 - 30;
      ctx.fillRect(60, y, w - 120, 2);
      y += 46;
      ctx.fillStyle = "#b3ab9a";
      const colW = (w - 120 - 44) / 2;
      for (let c = 0; c < 2; c++) for (let yy = y, n = 0; yy < h - 70; yy += 24, n++) ctx.fillRect(60 + c * (colW + 44), yy, n % 7 === 6 ? colW * 0.55 : colW, 9);
    },
    960,
    1280,
    headline,
  );
  return (
    <group position={[-0.84, 1.74, -0.75]} scale={0.78}>
      <mesh castShadow position={[0, 0, 0.012]}>
        <boxGeometry args={[0.5, 0.66, 0.024]} />
        <meshStandardMaterial color="#101011" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.0245]}>
        <planeGeometry args={[0.46, 0.62]} />
        <meshStandardMaterial color="#f4f1ea" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.36, 0.48]} />
        <meshStandardMaterial key={texture ? "print" : "blank"} map={texture ?? undefined} color={texture ? "#ffffff" : "#f3ecdd"} roughness={0.85} />
      </mesh>
      {/* glazing */}
      <mesh position={[0, 0, 0.0256]}>
        <planeGeometry args={[0.46, 0.62]} />
        <meshPhysicalMaterial color="#000000" transparent opacity={0.08} roughness={0.05} clearcoat={1} />
      </mesh>
    </group>
  );
}

// Low sun through blinds: a spot light wearing a striped mask, thrown across the wall.
function Blinds() {
  const mask = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.filter = "blur(5px)";
      ctx.fillStyle = "#fff";
      ctx.transform(1, -0.12, 0, 1, 0, h * 0.06);
      for (let i = 0; i < 8; i++) ctx.fillRect(w * 0.14, h * 0.14 + i * h * 0.094, w * 0.72, h * 0.052);
    },
    512,
    512,
    "blinds",
  );
  const [aim] = useState(() => {
    const o = new THREE.Object3D();
    o.position.set(0.1, 2.1, -0.76);
    return o;
  });
  return (
    <group>
      <primitive object={aim} />
      <spotLight position={[-3.4, 2.5, 2.4]} target={aim} map={mask ?? undefined} castShadow color="#ffc27a" intensity={mask ? 42 : 0} angle={0.36} penumbra={0.15} decay={1.6} distance={14} shadow-mapSize={[512, 512]} shadow-bias={-0.0005} />
    </group>
  );
}

const SUN = new THREE.Vector3(-2.6, 3.4, 2.4);

// Window light from the left. The pointer shifts it a little, so the shadows lean with it.
function KeyLight({ mapSize, still }: { mapSize: number; still: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null!);
  const cur = useRef({ x: 0, y: 0 });
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, delta) => {
    const tx = still ? 0 : store.pointerX;
    const ty = still ? 0 : store.pointerY;
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 2.4);
    cur.current.x += (tx - cur.current.x) * k;
    cur.current.y += (ty - cur.current.y) * k;
    light.current.position.set(SUN.x + cur.current.x * 1.4, SUN.y, SUN.z + cur.current.y * 0.9);
    if (Math.abs(tx - cur.current.x) > 1e-3 || Math.abs(ty - cur.current.y) > 1e-3) invalidate();
  });
  return (
    <directionalLight ref={light} castShadow position={SUN} color="#ffe6c4" intensity={2.6} shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0002} shadow-normalBias={0.006} shadow-radius={7} shadow-blurSamples={16}>
      <orthographicCamera attach="shadow-camera" args={[-3.2, 3.2, 3, -3, 0.5, 12]} />
    </directionalLight>
  );
}

// Mounted only once everything above it has loaded; tells the page to fade the scene in.
function Ready() {
  useEffect(() => {
    store.ready = true;
    dispatchEvent(new Event("sceneready"));
  }, []);
  return null;
}

function Studio({ thumb, title, headline, episodes, repos }: Omit<DeskProps, "tier">) {
  return (
    <group>
      <Room />
      <FramedPrint headline={headline} />
      <Blinds />
      <StandingDesk />
      <Monitor thumb={thumb} title={title} episodes={episodes} />
      <Laptop repos={repos} />
      <Keyboard />
      <Mouse />
      <Mug />
      <Microphone />
      <Model name="binder_notebook" position={[0.52, TOP + 0.002, 0.2]} rotation={[0, -0.2, 0]} />
      <Shelves />
      <Model name="potted_plant_01" position={[-1.55, 0, -0.3]} rotation={[0, 0.8, 0]} />
    </group>
  );
}

["potted_plant_01", "potted_plant_04", "binder_notebook", "Camera_01", "standing_picture_frame_01", "ceramic_vase_03"].forEach((n) => useGLTF.preload(`${MODELS}/${n}.glb`, false, true));

export default function DeskScene({ tier, ...content }: DeskProps) {
  const still = tier === "still";
  const lite = tier === "lite";
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={lite ? [1, 1.5] : [1, 1.75]}
      camera={{ fov: 32, near: 0.05, far: 40, position: SHOTS[0].pos.toArray() }}
      gl={{ antialias: lite, alpha: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 6, 15]} />
      <hemisphereLight args={["#aab6c8", "#3a2a1c", 0.55]} />
      <directionalLight position={[2.5, 2.2, 2.5]} intensity={0.5} color="#c9d6ff" />
      <KeyLight mapSize={lite ? 1024 : 2048} still={still} />
      <Rig still={still} drift={tier === "full"} />
      <Suspense fallback={null}>
        {/* Reflections come from a photograph of a real room. */}
        <Environment files="/hdri/room.hdr" environmentIntensity={0.55} />
        <Studio {...content} />
        <Ready />
      </Suspense>
      {tier === "full" ? (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <DepthOfField target={focus} worldFocusRange={1.4} bokehScale={2.2} resolutionScale={1} />
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.1} intensity={0.2} />
          <Vignette eskil={false} offset={0.25} darkness={0.62} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}
