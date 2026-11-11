"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { scene as store } from "@/lib/scene-store";
import type { DeskProps } from "./scene";

const Desk = dynamic(() => import("./scene"), { ssr: false });

type Tier = DeskProps["tier"] | "none";

function detect(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  try {
    const canvas = document.createElement("canvas");
    if (!(canvas.getContext("webgl2") || canvas.getContext("webgl"))) return "none";
  } catch {
    return "none";
  }
  if (nav.connection?.saveData) return "none";
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return "none";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "still";
  if (matchMedia("(pointer: coarse)").matches || innerWidth < 768) return "lite";
  return "full";
}

export function DeskMount(props: Omit<DeskProps, "tier">) {
  const [tier, setTier] = useState<Tier | null>(null);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<{ thumb: string; title: string } | null>(null);

  // The wheel of videos tells the monitor what to show.
  useEffect(() => {
    const onScreen = (e: Event) => {
      const { thumb, title } = (e as CustomEvent<{ thumb: string; title: string }>).detail;
      setScreen({ thumb: `/_next/image?url=${encodeURIComponent(thumb)}&w=1920&q=75`, title });
    };
    const onReady = () => setReady(true);
    // Thick glass catches the light where the pointer is.
    const onGlass = (e: PointerEvent) => {
      const glass = (e.target as Element | null)?.closest?.<HTMLElement>(".glass");
      if (!glass) return;
      const r = glass.getBoundingClientRect();
      glass.style.setProperty("--gx", `${e.clientX - r.left}px`);
      glass.style.setProperty("--gy", `${e.clientY - r.top}px`);
    };
    addEventListener("screen", onScreen);
    addEventListener("sceneready", onReady);
    addEventListener("pointermove", onGlass, { passive: true });
    return () => {
      removeEventListener("screen", onScreen);
      removeEventListener("sceneready", onReady);
      removeEventListener("pointermove", onGlass);
    };
  }, []);

  // The page text is already on screen; the scene loads once the browser is idle.
  useEffect(() => {
    const start = () => setTier(detect());
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);

  // Scroll position → which shot the camera is on (0 = first section, 1 = second, …).
  useEffect(() => {
    let frame = 0;
    let last = -2;
    const measure = () => {
      frame = 0;
      const sections = [...document.querySelectorAll<HTMLElement>("[data-shot]")];
      if (!sections.length) return;
      const mid = innerHeight / 2;
      const centres = sections.map((s) => {
        const r = s.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      let progress = 0;
      if (mid >= centres[centres.length - 1]) progress = centres.length - 1;
      else {
        for (let i = 0; i < centres.length - 1; i++) {
          if (mid >= centres[i] && mid < centres[i + 1]) {
            progress = i + (mid - centres[i]) / (centres[i + 1] - centres[i]);
            break;
          }
        }
      }
      store.progress = progress;
      // Each card is fully visible only while its section holds the middle of the screen, so cards never stack.
      sections.forEach((sec) => {
        const panel = sec.querySelector<HTMLElement>(".panel");
        if (!panel) return;
        const r = sec.getBoundingClientRect();
        const gap = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0;
        const edge = Math.min(mid - r.top, r.bottom - mid);
        const inside = gap > 0 ? 0 : Math.min(1, edge / (innerHeight * 0.16));
        panel.style.opacity = inside.toFixed(3);
        panel.style.transform = `translate3d(0, ${((1 - inside) * 28).toFixed(1)}px, 0) scale(${(0.97 + inside * 0.03).toFixed(4)})`;
        panel.style.pointerEvents = inside > 0.5 ? "auto" : "none";
      });
      // Several chapters can share one tab in the pill; each section names its tab.
      const tab = Number(sections[Math.round(progress)].dataset.tab ?? -1);
      if (tab !== last) {
        last = tab;
        dispatchEvent(new CustomEvent("shotchange", { detail: tab }));
      }
      store.invalidate();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      store.pointerX = (e.clientX / innerWidth) * 2 - 1;
      store.pointerY = (e.clientY / innerHeight) * 2 - 1;
      store.invalidate();
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("pointermove", onPointer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden="true" className="desk-backdrop fixed inset-0 z-0" data-still={tier === "none" || undefined}>
      <div className="desk-stage" data-ready={ready || undefined}>
        {tier && tier !== "none" ? <Desk {...props} {...(screen ?? {})} tier={tier} /> : null}
      </div>
      {tier && tier !== "none" && !ready ? <div className="desk-loading" /> : null}
    </div>
  );
}
