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
      // Haze behind the text column, on whichever side the nearest section puts its text.
      const near = sections[Math.round(progress)].dataset.side;
      document.documentElement.style.setProperty("--haze-l", near === "left" ? "1" : "0");
      document.documentElement.style.setProperty("--haze-r", near === "right" ? "1" : "0");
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
    <div aria-hidden="true" className="desk-backdrop fixed inset-0 z-0">
      {tier && tier !== "none" ? <Desk {...props} tier={tier} /> : null}
      <div className="haze-top" />
      <div className="haze haze-l" />
      <div className="haze haze-r" />
    </div>
  );
}
