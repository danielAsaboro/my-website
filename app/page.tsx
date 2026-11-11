import Link from "next/link";
import { DeskMount } from "@/components/desk/mount";
import { Island, LiveDate, Player } from "@/components/home/client";
import { getRepos, getVideos, getWriting } from "@/lib/feeds";
import { site } from "@/lib/site";

export const revalidate = 3600;

const monthYear = (iso: string) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(iso));
const dayMonth = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
const ext = { target: "_blank", rel: "noreferrer" } as const;

const section = "flex min-h-[100svh] items-end px-3 pb-4 pt-[44svh] md:min-h-[125svh] md:items-center md:px-10 md:py-28 lg:px-16";
const card = "panel glass w-full p-5 md:max-w-[min(36vw,31rem)] md:p-7";
const right = `${card} md:ml-auto`;
const h2 = "font-display text-[clamp(2rem,3.6vw,3.2rem)] font-extrabold leading-[.95] tracking-[-.045em]";
const row = "row group flex items-baseline gap-4";
const meta = "shrink-0 font-display text-[13px] tabular-nums text-white/55";
const more = "chip mt-5 inline-flex";

const lede = "mt-4 text-[17px] leading-[1.5] text-white/85 md:text-lg";
const num = "mb-4 font-display text-[13px] font-bold tabular-nums text-[var(--red)]";

const tabs = [
  { id: "story", label: "Story" },
  { id: "video", label: "Video" },
  { id: "writing", label: "Writing" },
  { id: "tools", label: "Tools" },
  { id: "contact", label: "Contact" },
];

export default async function Home() {
  const [{ latest, episodes }, writing, repos] = await Promise.all([getVideos(), getWriting(), getRepos()]);
  const lead = latest[0] ?? episodes[episodes.length - 1];
  const moreVideos = latest.slice(1, 4);
  const tools = repos.slice(0, 6);
  const pieces = writing.slice(0, 6);

  return (
    <div className="home">
      <DeskMount
        thumb={lead ? `/_next/image?url=${encodeURIComponent(lead.thumb)}&w=1920&q=75` : null}
        title={lead?.title ?? ""}
        episodes={episodes.map((e) => e.lesson)}
        repos={tools.length ? tools.map((r) => r.name) : ["tools"]}
      />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-center px-3 pt-3 md:justify-between md:px-10 md:pt-5 lg:px-16">
        <a href="#top" className="chip pointer-events-auto hidden md:inline-flex">{site.name}</a>
        <div className="pointer-events-auto md:absolute md:left-1/2 md:-translate-x-1/2">
          <Island tabs={tabs} />
        </div>
        <span className="chip pointer-events-auto hidden tabular-nums md:inline-flex">
          <span className="live-dot" aria-hidden="true" />
          <LiveDate />
        </span>
      </header>

      <main className="relative z-10">
        <section id="top" data-shot data-tab="-1" className="flex min-h-[100svh] items-end px-3 pb-4 pt-[44svh] md:px-10 md:pb-10 lg:px-16">
          <div className="panel w-full">
            <h1 className="font-display text-[clamp(3.4rem,11.4vw,12.5rem)] font-extrabold leading-[.82] tracking-[-.065em] md:whitespace-nowrap">
              Daniel<br className="md:hidden" /> Asaboro
            </h1>
            <div className="glass mt-5 flex flex-col gap-3 p-4 md:mt-7 md:flex-row md:items-center md:justify-between md:rounded-full md:px-7 md:py-3.5">
              <p className="font-display text-base font-semibold md:text-lg">
                {site.role} <span className="text-[var(--red)]">●</span> {site.city}
              </p>
              <p className="text-base text-white/80 md:text-lg">{site.line}</p>
              <div className="flex flex-wrap gap-2 font-display text-[14px] font-semibold">
                <a className="chip chip-solid" href={site.links.youtube} {...ext}>YouTube ↗</a>
                <a className="chip" href={site.links.x} {...ext}>X ↗</a>
                <a className="chip" href={site.links.github} {...ext}>GitHub ↗</a>
              </div>
            </div>
          </div>
        </section>

        <section id="story" data-shot data-tab="0" className={section}>
          <div className={right}>
            <p className={num}>01</p>
            <h2 className={h2}>I started with words.</h2>
            <p className={lede}>Two years of content marketing for SaaS companies. I learned how software is positioned, and how often the explanation collapses the moment a real person tries to use the product.</p>
          </div>
        </section>

        <section data-shot data-tab="0" className={section}>
          <div className={right}>
            <p className={num}>02</p>
            <h2 className={h2}>April 2023. I learned to code.</h2>
            <p className={lede}>Describing other people’s systems was no longer enough. I wanted to understand the machinery.</p>
            <blockquote className="mt-5 border-l-2 border-[var(--red)] pl-4 font-serif text-lg italic leading-snug md:text-xl">I didn’t leave writing to become a developer. I learned to build so I could understand what was worth writing about.</blockquote>
          </div>
        </section>

        <section data-shot data-tab="0" className={section}>
          <div className={right}>
            <p className={num}>03</p>
            <h2 className={h2}>What Developer Relations is.</h2>
            <p className={lede}>The distance between a team’s internal model of its product and a developer’s lived experience of it. I work in that gap: use the tool, hit what developers hit, then show the way through.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a className="chip" href="#video">On video</a>
              <a className="chip" href="#writing">In writing</a>
              <a className="chip" href="#tools">In working code</a>
            </div>
          </div>
        </section>

        <section id="video" data-shot data-tab="1" className={section}>
          <div className={card}>
            <p className={num}>04</p>
            <h2 className={h2}>I show it.</h2>
            {lead ? (
              <div className="mt-5 flex flex-col gap-4 md:flex-col-reverse md:gap-5">
                <Player id={lead.id} title={lead.title} thumb={lead.thumb} />
                <p className="text-xl font-bold leading-tight md:text-2xl md:leading-[1.15]">{lead.title}</p>
              </div>
            ) : null}
            <div className="rows mt-5">
              {moreVideos.map((v) => (
                <a key={v.id} href={v.url} {...ext} className={row}>
                  <span className="flex-1">{v.title}</span>
                  <span className={meta}>{dayMonth(v.published)}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="series" data-shot data-tab="1" className={section}>
          <div className={right}>
            <p className={num}>05</p>
            <h2 className={h2}>{site.series.name}</h2>
            <p className={lede}>Small apps that move everyday AI work onto your own machine. Every lesson is a video, a written walkthrough and a tested commit.</p>
            <div className="rows mt-4">
              {episodes.map((e) => (
                <a key={e.id} href={e.url} {...ext} className={`${row} py-2`}>
                  <span className="w-7 shrink-0 font-display text-[13px] font-bold tabular-nums text-[var(--red)]">{String(e.number).padStart(2, "0")}</span>
                  <span className="flex-1">{e.lesson}</span>
                </a>
              ))}
            </div>
            <a className={more} href={site.series.url} {...ext}>bringaihome.xyz ↗</a>
          </div>
        </section>

        <section id="writing" data-shot data-tab="2" className={section}>
          <div className={card}>
            <p className={num}>06</p>
            <h2 className={h2}>I write it down.</h2>
            <div className="rows mt-5">
              {pieces.map((w) =>
                w.external ? (
                  <a key={w.url} href={w.url} {...ext} className={row}>
                    <span className="flex-1 font-serif">{w.title}</span>
                    <span className={meta}>{monthYear(w.date)}</span>
                  </a>
                ) : (
                  <Link key={w.url} href={w.url} className={row}>
                    <span className="flex-1 font-serif">{w.title}</span>
                    <span className={meta}>{monthYear(w.date)}</span>
                  </Link>
                ),
              )}
            </div>
            <a className={more} href={site.links.hashnode} {...ext}>All writing ↗</a>
          </div>
        </section>

        <section id="tools" data-shot data-tab="3" className={section}>
          <div className={card}>
            <p className={num}>07</p>
            <h2 className={h2}>I build it.</h2>
            <div className="rows mt-5">
              {tools.map((r) => (
                <a key={r.name} href={r.homepage ?? r.url} {...ext} className={`${row} flex-col gap-0.5`}>
                  <span className="font-display text-[17px] font-bold tracking-[-.02em]">{r.name}</span>
                  <span className="line-clamp-2 text-[14px] leading-snug text-white/65">{r.description}</span>
                </a>
              ))}
            </div>
            <a className={more} href={site.links.github} {...ext}>All repos ↗</a>
          </div>
        </section>

        <section id="contact" data-shot data-tab="4" className={section}>
          <div className={right}>
            <p className={num}>08</p>
            <h2 className={h2}>The work is public. The conversation can be too.</h2>
            <div className="rows mt-5 font-display text-xl font-bold tracking-[-.03em] md:text-2xl">
              <a className={row} href={site.links.x} {...ext}><span className="flex-1">X</span><span className={meta}>@DisturbedCoin</span></a>
              <a className={row} href={site.links.youtube} {...ext}><span className="flex-1">YouTube</span></a>
              <a className={row} href={site.links.github} {...ext}><span className="flex-1">GitHub</span></a>
              <a className={row} href={site.links.linkedin} {...ext}><span className="flex-1">LinkedIn</span></a>
              <Link className={row} href="/about"><span className="flex-1">About</span></Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
