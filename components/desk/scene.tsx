"use client";

import { RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { scene as store } from "@/lib/scene-store";

export type DeskProps = {
  thumb: string | null;
  tapes: number;
  cartridges: number;
  headline: string;
  tier: "full" | "lite" | "still";
};

const PAPER = "#e9e1d0";
const SHEET = "#fbf7ee";
const INK = "#1c1b19";
const CHAR = "#383531";
const MID = "#9a927f";
const RED = "#e0432b";

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; ox: number; oy: number; back: number };
// ox / oy slide the picture sideways or up (as a fraction of the screen) to leave room for the text.
// back: how far the camera steps back on a phone, where the frame is much narrower.
const shot = (pos: THREE.Vector3Tuple, look: THREE.Vector3Tuple, ox = 0, oy = 0, back = 1.55): Shot => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), ox, oy, back });

// One camera position per page section, in page order.
const SHOTS: Shot[] = [
  shot([0.7, 4.1, 11.8], [-0.1, 0.9, -0.3], 0, 0.17, 1.12), // whole desk, name underneath
  shot([0.5, 1.9, 4.9], [0, 1.4, -1.5], 0.2), // monitor, text left
  shot([-2.2, 1.9, 3.4], [-3.3, 0.55, -1.0], 0.2), // tapes, text left
  shot([3.2, 4.8, 3.6], [3.0, 0, 0.9], -0.2), // pages, text right
  shot([-2.0, 3.9, 6.0], [-2.9, 0.1, 1.7], 0.23), // cartridges, text left
  shot([5.4, 2.3, 3.6], [3.2, 0.6, -1.1], -0.2), // camera and mug, text right
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

function Rig({ still }: { still: boolean }) {
  const { camera, size, invalidate } = useThree();
  const pos = useRef(SHOTS[0].pos.clone());
  const look = useRef(SHOTS[0].look.clone());
  const target = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const portrait = size.width < 768;

  useEffect(() => {
    store.invalidate = invalidate;
    return () => {
      store.invalidate = () => {};
    };
  }, [invalidate]);

  const offset = useRef({ x: 0, y: 0, w: 0, h: 0 });

  useFrame((_, delta) => {
    const { pos: targetPos, look: targetLook } = target.current;
    const p = still ? 0 : Math.min(SHOTS.length - 1, Math.max(0, store.progress));
    const i = Math.min(SHOTS.length - 2, Math.floor(p));
    const t = smooth(clamp01((p - i - 0.18) / 0.64));
    targetPos.lerpVectors(SHOTS[i].pos, SHOTS[i + 1].pos, t);
    targetLook.lerpVectors(SHOTS[i].look, SHOTS[i + 1].look, t);
    // Slide the picture so the subject sits beside the text on wide screens and above it on phones.
    const ox = portrait ? 0 : SHOTS[i].ox + (SHOTS[i + 1].ox - SHOTS[i].ox) * t;
    const oy = portrait ? 0.2 : SHOTS[i].oy + (SHOTS[i + 1].oy - SHOTS[i].oy) * t;
    // Narrow screens see less of the desk, so step back.
    targetPos.sub(targetLook).multiplyScalar(portrait ? SHOTS[i].back + (SHOTS[i + 1].back - SHOTS[i].back) * t : 1).add(targetLook);
    if (!still) {
      targetPos.x += store.pointerX * 0.3;
      targetPos.y -= store.pointerY * 0.15;
    }
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
    pos.current.lerp(targetPos, k);
    look.current.lerp(targetLook, k);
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
    light.current.position.set(-3.2 + cur.current.x * 5, 7.5, 3.2 + cur.current.y * 3.2);
    if (Math.abs(tx - cur.current.x) > 1e-3 || Math.abs(ty - cur.current.y) > 1e-3) invalidate();
  });

  return (
    <directionalLight ref={light} castShadow intensity={2.9} color="#fff3df" position={[-3.2, 7.5, 3.2]} shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0004} shadow-normalBias={0.035} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.5, 26]} />
    </directionalLight>
  );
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
      tex.anisotropy = 4;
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

function Monitor({ thumb }: { thumb: string | null }) {
  const texture = useScreenTexture(thumb);
  return (
    <group position={[0, 0, -1.5]}>
      <mesh castShadow receiveShadow position={[0, 0.03, 0.05]}>
        <cylinderGeometry args={[0.56, 0.62, 0.06, 48]} />
        <meshStandardMaterial color={INK} roughness={0.55} />
      </mesh>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[0.16, 1, 0.1]} />
        <meshStandardMaterial color={INK} roughness={0.55} />
      </mesh>
      <group position={[0, 1.52, 0.08]} rotation={[-0.05, 0, 0]}>
        <RoundedBox args={[3.44, 2.06, 0.13]} radius={0.05} smoothness={4} castShadow>
          <meshStandardMaterial color={INK} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0.03, 0.067]}>
          <planeGeometry args={[3.24, 1.8225]} />
          {texture ? <meshBasicMaterial key="on" map={texture} toneMapped={false} /> : <meshBasicMaterial key="off" color="#0b0b0b" />}
        </mesh>
        <mesh position={[1.56, -0.955, 0.067]}>
          <circleGeometry args={[0.022, 16]} />
          <meshBasicMaterial color={RED} />
        </mesh>
      </group>
    </group>
  );
}

function Keyboard() {
  const keys = useRef<THREE.InstancedMesh>(null!);
  const cols = 14;
  const rows = 5;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        m.setPosition((col - (cols - 1) / 2) * 0.132, 0.085, (r - (rows - 1) / 2) * 0.132);
        keys.current.setMatrixAt(n, m);
        keys.current.setColorAt(n, c.set(r === 2 && col === cols - 1 ? RED : CHAR));
        n++;
      }
    }
    keys.current.instanceMatrix.needsUpdate = true;
    if (keys.current.instanceColor) keys.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group position={[0, 0, 0.55]}>
      <RoundedBox args={[2.02, 0.07, 0.8]} radius={0.03} smoothness={3} position={[0, 0.035, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={INK} roughness={0.6} />
      </RoundedBox>
      <instancedMesh ref={keys} args={[undefined, undefined, cols * rows]} castShadow>
        <boxGeometry args={[0.112, 0.035, 0.112]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  );
}

// A standing row of tapes: one per episode of the series.
function Tapes({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null!);
  const invalidate = useThree((s) => s.invalidate);
  const step = 0.2;
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 10);
    let moving = false;
    group.current.children.forEach((child, i) => {
      const target = store.hoverKind === "tape" && store.hoverIndex === i ? 0.32 : 0;
      child.position.y += (target - child.position.y) * k;
      if (Math.abs(target - child.position.y) > 1e-3) moving = true;
    });
    if (moving) invalidate();
  });
  return (
    <group position={[-3.3 - ((count - 1) * step) / 2, 0, -1.0]} rotation={[0, 0.28, 0]}>
      <mesh castShadow receiveShadow position={[-0.2, 0.42, 0]}>
        <boxGeometry args={[0.14, 0.84, 0.66]} />
        <meshStandardMaterial color={MID} roughness={0.8} />
      </mesh>
      <group ref={group}>
        {Array.from({ length: count }, (_, i) => (
          <group key={i} position={[i * step, 0, 0]}>
            <group rotation={[0, 0, i === count - 1 ? -0.16 : 0]} position={[i === count - 1 ? 0.06 : 0, 0, 0]}>
              <mesh castShadow receiveShadow position={[0, 0.53, 0]}>
                <boxGeometry args={[0.17, 1.06, 0.74]} />
                <meshStandardMaterial color={i % 2 ? CHAR : INK} roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.62, 0.3705]}>
                <planeGeometry args={[0.13, 0.62]} />
                <meshStandardMaterial color={SHEET} roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.86, 0.371]}>
                <planeGeometry args={[0.13, 0.09]} />
                <meshStandardMaterial color={RED} roughness={0.8} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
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

function useFrontPage(headline: string) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let alive = true;
    let made: THREE.CanvasTexture | null = null;
    const draw = () => {
      if (!alive) return;
      const serif = getComputedStyle(document.documentElement).getPropertyValue("--font-libre-baskerville").trim() || "Georgia";
      const w = 768;
      const h = 1008;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = SHEET;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.font = `700 74px ${serif}, Georgia, serif`;
      ctx.fillText("The Daniel Post", w / 2, 112);
      ctx.fillRect(48, 140, w - 96, 5);
      ctx.fillRect(48, 152, w - 96, 1.5);
      ctx.textAlign = "left";
      ctx.font = `700 62px ${serif}, Georgia, serif`;
      const lines = wrap(ctx, headline || "Field notes", w - 96, 4);
      lines.forEach((l, i) => ctx.fillText(l, 48, 240 + i * 70));
      let y = 240 + lines.length * 70 + 4;
      ctx.fillRect(48, y, w - 96, 1.5);
      y += 34;
      ctx.fillStyle = "#b9b1a0";
      const colW = (w - 96 - 36) / 2;
      for (let c = 0; c < 2; c++) {
        for (let yy = y, n = 0; yy < h - 60; yy += 19, n++) {
          const short = n % 7 === 6;
          ctx.fillRect(48 + c * (colW + 36), yy, short ? colW * 0.55 : colW, 7);
        }
      }
      made = new THREE.CanvasTexture(canvas);
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 8;
      setTexture(made);
      invalidate();
    };
    document.fonts.ready.then(draw);
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [headline, invalidate]);
  return texture;
}

// A loose stack of pages; the top sheet carries the newest headline.
function Pages({ headline }: { headline: string }) {
  const texture = useFrontPage(headline);
  const sheets = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ rot: Math.sin(i * 12.9898) * 0.11, x: Math.sin(i * 4.1) * 0.05, z: Math.cos(i * 7.3) * 0.05 })), []);
  const top = sheets.length * 0.011;
  return (
    <group position={[3.0, 0, 0.9]} rotation={[0, -0.22, 0]}>
      {sheets.map((s, i) => (
        <mesh key={i} castShadow receiveShadow position={[s.x, 0.0055 + i * 0.011, s.z]} rotation={[0, s.rot, 0]}>
          <boxGeometry args={[1.62, 0.01, 2.12]} />
          <meshStandardMaterial color={i % 3 === 1 ? "#f1ebdd" : SHEET} roughness={0.95} />
        </mesh>
      ))}
      <mesh receiveShadow castShadow position={[0, top + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[1.62, 2.126]} />
        <meshStandardMaterial key={texture ? "page" : "blank"} map={texture ?? undefined} color={texture ? "#ffffff" : SHEET} roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0.98, top + 0.03, 0.35]} rotation={[Math.PI / 2, 0, 0.5]}>
        <cylinderGeometry args={[0.028, 0.028, 1.15, 16]} />
        <meshStandardMaterial color={RED} roughness={0.4} />
      </mesh>
    </group>
  );
}

// Flat cartridges, one per repo.
function Cartridges({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null!);
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 10);
    let moving = false;
    group.current.children.forEach((child, i) => {
      const on = store.hoverKind === "cartridge" && store.hoverIndex === i;
      const ty = on ? 0.3 : 0;
      const tr = on ? -0.22 : 0;
      child.position.y += (ty - child.position.y) * k;
      child.rotation.x += (tr - child.rotation.x) * k;
      if (Math.abs(ty - child.position.y) > 1e-3) moving = true;
    });
    if (moving) invalidate();
  });
  return (
    <group ref={group} position={[-3.75, 0, 1.2]} rotation={[0, 0.22, 0]}>
      {Array.from({ length: count }, (_, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <group key={i} position={[col * 0.92, 0, row * 1.14]}>
            <group rotation={[0, Math.sin(i * 5.7) * 0.09, 0]}>
              <RoundedBox args={[0.8, 0.2, 1.02]} radius={0.04} smoothness={3} position={[0, 0.1, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={i === 1 ? RED : i % 2 ? CHAR : INK} roughness={0.55} />
              </RoundedBox>
              <mesh position={[0, 0.2015, -0.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[0.6, 0.56]} />
                <meshStandardMaterial color={SHEET} roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.2018, -0.29]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.6, 0.1]} />
                <meshStandardMaterial color={i === 1 ? INK : RED} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.2015, 0.37]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.44, 0.05]} />
                <meshStandardMaterial color="#0c0c0b" roughness={1} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

function Camera() {
  const legs = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  return (
    <group position={[2.75, 0, -1.75]} rotation={[0, -0.45, 0]}>
      {legs.map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh castShadow position={[0, 0.48, 0.2]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.016, 1.06, 10]} />
            <meshStandardMaterial color={CHAR} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh castShadow position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.1, 16]} />
        <meshStandardMaterial color={CHAR} roughness={0.5} />
      </mesh>
      <RoundedBox args={[0.7, 0.46, 0.38]} radius={0.05} smoothness={3} position={[0, 1.28, 0]} castShadow>
        <meshStandardMaterial color={INK} roughness={0.5} />
      </RoundedBox>
      <mesh castShadow position={[-0.06, 1.27, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.17, 0.15, 0.3, 32]} />
        <meshStandardMaterial color={CHAR} roughness={0.4} />
      </mesh>
      <mesh position={[-0.06, 1.27, 0.472]}>
        <circleGeometry args={[0.12, 32]} />
        <meshStandardMaterial color="#070707" roughness={0.1} metalness={0.4} />
      </mesh>
      <mesh position={[0.26, 1.42, 0.192]}>
        <circleGeometry args={[0.028, 16]} />
        <meshBasicMaterial color={RED} />
      </mesh>
    </group>
  );
}

function Mug() {
  return (
    <group position={[4.0, 0, -0.55]}>
      <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.27, 0.24, 0.6, 40]} />
        <meshStandardMaterial color={SHEET} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.602, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.235, 40]} />
        <meshStandardMaterial color="#2a1c14" roughness={0.2} />
      </mesh>
      <mesh castShadow position={[0.3, 0.31, 0]}>
        <torusGeometry args={[0.15, 0.036, 12, 28]} />
        <meshStandardMaterial color={SHEET} roughness={0.35} />
      </mesh>
    </group>
  );
}

export default function Desk({ thumb, tapes, cartridges, headline, tier }: DeskProps) {
  const still = tier === "still";
  const lite = tier === "lite";
  return (
    <Canvas
      shadows="percentage"
      flat
      frameloop="demand"
      dpr={lite ? [1, 1.5] : [1, 2]}
      camera={{ fov: 32, near: 0.1, far: 60, position: SHOTS[0].pos.toArray() }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[PAPER]} />
      <fog attach="fog" args={[PAPER, 20, 44]} />
      <hemisphereLight args={["#fffaf0", "#cfc5b0", 0.95]} />
      <KeyLight mapSize={lite ? 1024 : 2048} still={still} />
      <Rig still={still} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={PAPER} roughness={1} />
      </mesh>
      <Monitor thumb={thumb} />
      <Keyboard />
      <Tapes count={tapes} />
      <Pages headline={headline} />
      <Cartridges count={cartridges} />
      <Camera />
      <Mug />
    </Canvas>
  );
}
