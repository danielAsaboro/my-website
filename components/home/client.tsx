"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { setHover, type HoverKind } from "@/lib/scene-store";

export function LiveDate() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => setLabel(new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return <time suppressHydrationWarning>{label}</time>;
}

export function Player({ id, title, thumb }: { id: string; title: string; thumb: string }) {
  const [playing, setPlaying] = useState(false);
  const disc = "grid h-14 w-14 place-items-center rounded-full bg-[var(--red)] text-white transition-transform duration-200 group-hover:scale-110";
  const icon = (
    <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true">
      <path d="M1 1.2v17.6L17 10z" fill="currentColor" />
    </svg>
  );
  if (playing) {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-foreground shadow-[0_18px_40px_-18px_rgb(0_0_0/.55)]">
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <>
      {/* Phones: the thumbnail is the button. Wide screens: the monitor on the desk already shows it. */}
      <button type="button" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`} className="group relative block aspect-video w-full cursor-pointer overflow-hidden bg-foreground shadow-[0_18px_40px_-18px_rgb(0_0_0/.55)] md:hidden">
        <Image src={thumb} alt="" fill sizes="100vw" className="object-cover" />
        <span className={`${disc} absolute bottom-4 left-4`}>{icon}</span>
      </button>
      <button type="button" onClick={() => setPlaying(true)} className="group hidden cursor-pointer items-center gap-4 font-display text-lg font-bold md:inline-flex">
        <span className={disc}>{icon}</span>
        Play
      </button>
    </>
  );
}

// A row in the page that lifts its matching object on the desk while hovered or focused.
export function Linked({ kind, index, href, className, children }: { kind: HoverKind; index: number; href: string; className?: string; children: ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className={className}
      onPointerEnter={() => setHover(kind, index)}
      onPointerLeave={() => setHover(null)}
      onFocus={() => setHover(kind, index)}
      onBlur={() => setHover(null)}
    >
      {children}
    </a>
  );
}
