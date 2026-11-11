"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { setHover, type HoverKind } from "@/lib/scene-store";

export function LiveDate() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => setLabel(new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return <time suppressHydrationWarning>{label}</time>;
}

// The pill at the top. Its highlight slides to whichever section is on screen.
export function Island({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [active, setActive] = useState(-1);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const thumb = useRef<HTMLSpanElement>(null);
  const pill = useRef<HTMLElement>(null);

  useEffect(() => {
    const onShot = (e: Event) => setActive((e as CustomEvent<number>).detail - 1);
    addEventListener("shotchange", onShot);
    return () => removeEventListener("shotchange", onShot);
  }, []);

  useEffect(() => {
    const el = links.current[active];
    const t = thumb.current;
    if (!t) return;
    if (!el) {
      t.style.opacity = "0";
      return;
    }
    t.style.opacity = "1";
    t.style.width = `${el.offsetWidth}px`;
    t.style.transform = `translateX(${el.offsetLeft}px)`;
    // a small squash, like the island reacting
    pill.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.045, .94)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" });
  }, [active]);

  return (
    <nav ref={pill} aria-label="Sections" className="island">
      <span ref={thumb} className="island-thumb" aria-hidden="true" />
      {tabs.map((t, i) => (
        <a
          key={t.id}
          href={`#${t.id}`}
          ref={(el) => {
            links.current[i] = el;
          }}
          aria-current={active === i ? "true" : undefined}
          className="island-tab"
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}

export function Player({ id, title, thumb }: { id: string; title: string; thumb: string }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPlaying(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [playing]);
  const icon = (
    <svg width="16" height="18" viewBox="0 0 18 20" aria-hidden="true">
      <path d="M1 1.2v17.6L17 10z" fill="currentColor" />
    </svg>
  );
  return (
    <>
      {/* Phones show the thumbnail; on wide screens the monitor on the desk already shows it. */}
      <button type="button" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`} className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl md:hidden">
        <Image src={thumb} alt="" fill sizes="100vw" className="object-cover" />
        <span className="play-disc absolute bottom-3 left-3">{icon}</span>
      </button>
      <button type="button" onClick={() => setPlaying(true)} className="group hidden cursor-pointer items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-5 font-display text-[15px] font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/20 md:inline-flex">
        <span className="play-disc">{icon}</span>
        Play
      </button>
      {playing
        ? createPortal(
            <div className="theatre" role="dialog" aria-modal="true" aria-label={title} onClick={() => setPlaying(false)}>
              <div className="theatre-frame" onClick={(e) => e.stopPropagation()}>
                <iframe
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
                  title={title}
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
              <button type="button" className="theatre-close" onClick={() => setPlaying(false)} aria-label="Close video">
                ✕
              </button>
            </div>,
            document.body,
          )
        : null}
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
