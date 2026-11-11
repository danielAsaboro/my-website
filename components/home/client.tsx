"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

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
    const onShot = (e: Event) => setActive((e as CustomEvent<number>).detail);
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

function Theatre({ id, title, source, onClose }: { id: string; title: string; source: "youtube" | "x"; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="theatre" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={source === "x" ? "theatre-frame theatre-post" : "theatre-frame"} onClick={(e) => e.stopPropagation()}>
        <iframe
          className="absolute inset-0 h-full w-full"
          src={source === "x" ? `https://platform.twitter.com/embed/Tweet.html?id=${id}&theme=dark&dnt=true` : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
      <button type="button" className="theatre-close" onClick={onClose} aria-label="Close video">
        ✕
      </button>
    </div>,
    document.body,
  );
}

const playIcon = (
  <svg width="16" height="18" viewBox="0 0 18 20" aria-hidden="true">
    <path d="M1 1.2v17.6L17 10z" fill="currentColor" />
  </svg>
);

export type ReelItem = { id: string; title: string; thumb: string; tag?: string; source?: "youtube" | "x" };

// A wheel of video previews. The one in the middle is live: it plays on click and shows on the monitor in the scene.
export function Reel({ items, label }: { items: ReelItem[]; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState<ReelItem | null>(null);
  const drag = useRef({ on: false, moved: false, x: 0, left: 0 });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const layout = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const mid = box.left + box.width / 2;
      let best = 0;
      let bestD = Infinity;
      [...el.children].forEach((child, i) => {
        const card = child as HTMLElement;
        const r = card.getBoundingClientRect();
        // offsetWidth ignores the transform, so the maths stays stable while cards scale
        const d = (r.left + r.width / 2 - mid) / card.offsetWidth;
        const a = Math.abs(d);
        if (a < bestD) {
          bestD = a;
          best = i;
        }
        if (still) return;
        const c = Math.max(-2, Math.min(2, d));
        card.style.transform = `translateZ(${(-Math.abs(c) * 90).toFixed(1)}px) rotateY(${(-c * 30).toFixed(2)}deg) scale(${(1 - Math.min(Math.abs(c), 2) * 0.1).toFixed(3)})`;
        card.style.opacity = (1 - Math.min(a, 3) * 0.2).toFixed(3);
        card.style.zIndex = String(100 - Math.round(a * 10));
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(layout);
    };
    layout();
    el.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      el.removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items.length]);

  // Tell the scene which video is in the middle: when the wheel settles, and when this wheel scrolls into view.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const item = items[active];
    if (!item || !seen) return;
    const id = setTimeout(() => dispatchEvent(new CustomEvent("screen", { detail: { thumb: item.thumb, title: item.title } })), 180);
    return () => clearTimeout(id);
  }, [active, items, seen]);

  const go = (i: number) => {
    const el = track.current;
    const card = el?.children[Math.max(0, Math.min(items.length - 1, i))] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: "smooth" });
  };

  const current = items[active];
  return (
    <div
      className="reel"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
    >
      <div
        ref={track}
        className="reel-track"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !track.current) return;
          drag.current = { on: true, moved: false, x: e.clientX, left: track.current.scrollLeft };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.on || !track.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 4) {
            d.moved = true;
            track.current.classList.add("is-dragging");
          }
          if (d.moved) track.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => {
          drag.current.on = false;
          track.current?.classList.remove("is-dragging");
          if (drag.current.moved) go(active);
        }}
        onPointerLeave={() => {
          if (!drag.current.on) return;
          drag.current.on = false;
          track.current?.classList.remove("is-dragging");
          go(active);
        }}
      >
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className="reel-card"
            aria-label={i === active ? `Play: ${item.title}` : item.title}
            aria-current={i === active ? "true" : undefined}
            onClick={() => {
              if (drag.current.moved) {
                drag.current.moved = false;
                return;
              }
              if (i === active) setPlaying(item);
              else go(i);
            }}
          >
            <Image src={item.thumb} alt="" fill sizes="(min-width: 768px) 30vw, 70vw" className="object-cover" draggable={false} />
            {item.tag ? <span className="reel-tag">{item.tag}</span> : null}
            <span className="reel-play play-disc">{playIcon}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className="chip" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous video">←</button>
        <button type="button" className="chip" onClick={() => go(active + 1)} disabled={active === items.length - 1} aria-label="Next video">→</button>
        <p className="min-w-0 flex-1 truncate font-display text-base font-semibold md:text-lg" aria-live="polite">
          {current?.tag ? <span className="mr-2 text-[var(--red)]">{current.tag}</span> : null}
          {current?.title}
        </p>
        <span className="shrink-0 font-display text-[13px] tabular-nums text-white/55">
          {active + 1} / {items.length}
        </span>
      </div>
      {playing ? <Theatre id={playing.id} title={playing.title} source={playing.source ?? "youtube"} onClose={() => setPlaying(null)} /> : null}
    </div>
  );
}

// A card that turns over: headline on the front, the gist and the link on the back.
export function Flip({ front, back }: { front: ReactNode; back: ReactNode }) {
  const [turned, setTurned] = useState(false);
  return (
    <div className="flip" data-turned={turned || undefined} onClick={() => setTurned((t) => !t)} onPointerLeave={(e) => e.pointerType === "mouse" && setTurned(false)}>
      <div className="flip-inner">
        <div className="flip-face flip-front">{front}</div>
        <div className="flip-face flip-back">{back}</div>
      </div>
    </div>
  );
}
