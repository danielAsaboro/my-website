"use client";

import { Environment, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { scene as store } from "@/lib/scene-store";

export type DeskProps = {
  thumb: string | null;
  repos: string[];
  tier: "full" | "lite" | "still";
};

const NIGHT = "#0a0908";
const TOP = 0.788; // height of the desk surface, in metres

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; ox: number; oy: number; back: number };
// ox / oy slide the picture sideways or up (as a fraction of the screen) to leave room for the text.
// back: how far the camera steps back on a phone, where the frame is much narrower.
const shot = (pos: THREE.Vector3Tuple, look: THREE.Vector3Tuple, ox = 0, oy = 0, back = 1.55): Shot => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), ox, oy, back });

// One camera position per page section, in page order. Units are metres.
const SHOTS: Shot[] = [
  shot([0.25, 1.5, 2.7], [0, 0.98, -0.05], 0, 0.12, 1.15), // the whole desk
  shot([1.25, 1.22, 0.85], [0.62, 0.86, -0.08], -0.2), // books and notebook
  shot([-1.55, 1.2, 0.95], [-0.58, 0.92, 0.02], -0.2), // laptop, from the side
  shot([0.82, 1.0, 0.82], [0.42, 0.84, 0.27], -0.2), // stills camera
  shot([0.4, 1.13, 1.3], [0.03, 1.02, -0.1], 0.2), // television
  shot([-0.25, 1.15, 0.95], [-0.03, 0.82, 0.3], -0.2), // tape players
  shot([0.72, 1.5, 0.5], [0.66, 0.8, -0.08], 0.2), // books from above
  shot([-0.22, 1.14, 0.98], [-0.6, 1.02, -0.02], 0.2), // laptop screen
  shot([1.7, 1.75, 2.3], [0, 0.9, 0], -0.18, 0, 1.3), // pulling away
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
    if (pos.current.distanceToSquared(targetPos) > 1e-5 || look.current.distanceToSquared(targetLook) > 1e-5) invalidate();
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

/* ---------- scanned models (Poly Haven, CC0) ---------- */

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

// The television plays the latest video's picture.
function Television({ thumb }: { thumb: string | null }) {
  const texture = useScreenTexture(thumb);
  return (
    <group position={[0.03, TOP, -0.12]} rotation={[0, -0.06, 0]}>
      <Model name="Television_01" />
      <mesh position={[-0.058, 0.27, 0.2]}>
        <planeGeometry args={[0.375, 0.211]} />
        <meshBasicMaterial key={texture ? "on" : "off"} map={texture ?? undefined} color={texture ? "#ffffff" : "#050506"} toneMapped={false} />
      </mesh>
      <pointLight position={[-0.05, 0.26, 0.5]} color="#dfe7ff" intensity={0.35} distance={2.2} decay={2} />
    </group>
  );
}

// The laptop screen lists the newest repos, as a terminal would.
function Laptop({ repos }: { repos: string[] }) {
  const texture = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = "#07120b";
      ctx.fillRect(0, 0, w, h);
      ctx.font = "600 44px ui-monospace, Menlo, monospace";
      ctx.fillStyle = "#7dffa0";
      ctx.fillText("$ ls ~/danielAsaboro", 48, 96);
      repos.slice(0, 6).forEach((r, i) => {
        ctx.fillStyle = i === 0 ? "#ffffff" : "#58d67c";
        ctx.fillText(`  ${r}/`, 48, 176 + i * 70);
      });
      ctx.fillStyle = "#7dffa0";
      ctx.fillRect(48, 176 + Math.min(6, repos.length) * 70 - 36, 26, 46);
    },
    1024,
    768,
    repos.join(","),
  );
  return (
    <group position={[-0.58, TOP, 0.02]} rotation={[0, 0.42, 0]}>
      <Model name="classic_laptop" />
      <mesh position={[-0.03, 0.337, -0.196]} rotation={[-0.065, 0, 0]}>
        <planeGeometry args={[0.395, 0.32]} />
        <meshBasicMaterial key={texture ? "on" : "off"} map={texture ?? undefined} color={texture ? "#ffffff" : "#050806"} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.35, 0.25]} color="#9dffb8" intensity={0.1} distance={1.4} decay={2} />
    </group>
  );
}

const LAMP_HEAD = new THREE.Vector3(-0.55, TOP + 0.74, -0.2);
const LAMP_AIM = new THREE.Vector3(0.12, TOP, 0.16);

// The lamp is the key light. The pointer nudges where it points, so the shadows lean with it.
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
    aim.position.set(LAMP_AIM.x + cur.current.x * 0.35, TOP, LAMP_AIM.z + cur.current.y * 0.22);
    if (Math.abs(tx - cur.current.x) > 1e-3 || Math.abs(ty - cur.current.y) > 1e-3) invalidate();
  });
  return (
    <group>
      <Model name="desk_lamp_arm_01" position={[-0.93, TOP + 0.088, -0.36]} rotation={[0, 1.15 + Math.PI, 0]} />
      <primitive object={aim} />
      <spotLight
        position={LAMP_HEAD}
        target={aim}
        castShadow
        color="#ffd6a0"
        intensity={17}
        angle={1.0}
        penumbra={0.9}
        decay={1.8}
        distance={7}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.004}
        shadow-radius={6}
        shadow-blurSamples={16}
      />
    </group>
  );
}

function Room() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1b1613" roughness={0.85} />
      </mesh>
      <mesh position={[0, 3, -0.62]} receiveShadow>
        <planeGeometry args={[30, 8]} />
        <meshStandardMaterial color="#3a332d" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Props({ thumb, repos }: { thumb: string | null; repos: string[] }) {
  return (
    <group>
      <Model name="metal_office_desk" />
      <Television thumb={thumb} />
      <Laptop repos={repos} />
      <Model name="book_encyclopedia_set_01" position={[0.42, TOP, -0.36]} />
      <Model name="binder_notebook" position={[0.56, TOP + 0.002, 0.08]} rotation={[0, -0.3, 0]} />
      <Model name="Camera_01" position={[0.42, TOP, 0.3]} rotation={[0, -0.7, 0]} />
      <Model name="vintage_video_camera" position={[0.36, TOP + 0.002, -0.02]} rotation={[0, -0.5, 0]} />
      <Model name="cassette_player" position={[-0.17, TOP + 0.05, 0.3]} rotation={[0, 0.3, 0]} />
      <Model name="portable_cassette_player" position={[0.13, TOP + 0.02, 0.33]} rotation={[-Math.PI / 2, 0, 0.4]} />
    </group>
  );
}

["metal_office_desk", "Television_01", "classic_laptop", "book_encyclopedia_set_01", "binder_notebook", "Camera_01", "vintage_video_camera", "cassette_player", "portable_cassette_player", "desk_lamp_arm_01"].forEach((n) => useGLTF.preload(`${MODELS}/${n}.glb`, false, true));

export default function DeskScene({ thumb, repos, tier }: DeskProps) {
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
      <fog attach="fog" args={[NIGHT, 5, 16]} />
      <hemisphereLight args={["#56607a", "#2a1c10", 0.5]} />
      <directionalLight position={[1.4, 1.6, 2.2]} intensity={0.7} color="#c9d6ff" />
      <directionalLight position={[1.5, 2.2, -0.4]} intensity={1.1} color="#9fb6ff" />
      <Lamp mapSize={lite ? 1024 : 2048} still={still} />
      <Rig still={still} />
      <Room />
      <Suspense fallback={null}>
        {/* Reflections come from a photograph of a real studio. */}
        <Environment files="/hdri/studio.hdr" environmentIntensity={0.42} />
        <Props thumb={thumb} repos={repos} />
      </Suspense>
      {tier === "full" ? (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <DepthOfField target={focus} worldFocusRange={1.1} bokehScale={2.4} resolutionScale={1} />
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.1} intensity={0.22} />
          <Vignette eskil={false} offset={0.22} darkness={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}
