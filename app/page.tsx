import Link from "next/link";
import { DeskMount } from "@/components/desk/mount";
import { Flip, Island, LiveDate, Reel } from "@/components/home/client";
import { getRepos, getVideos, getWriting } from "@/lib/feeds";
import { site } from "@/lib/site";
import { xVideos } from "@/lib/x-videos";

export const revalidate = 3600;

const monthYear = (iso: string) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(iso));
const ext = { target: "_blank", rel: "noreferrer" } as const;

const section = "flex min-h-[100svh] items-end px-3 pb-4 pt-[44svh] md:min-h-[125svh] md:items-center md:px-10 md:py-28 lg:px-16";
const card = "panel glass w-full p-5 md:max-w-[min(36vw,31rem)] md:p-7";
const right = `${card} md:ml-auto`;
const h2 = "font-display text-[clamp(2rem,3.6vw,3.2rem)] font-extrabold leading-[.95] tracking-[-.045em]";
const row = "row group flex items-baseline gap-4";
const meta = "shrink-0 font-display text-[13px] tabular-nums text-white/55";

const tray = "flex min-h-[100svh] items-end px-3 pb-4 pt-[40svh] md:min-h-[125svh] md:px-10 md:pb-8 lg:px-16";
const trayCard = "panel glass w-full overflow-hidden p-5 md:p-6";
const trayHead = "mb-4 flex items-end justify-between gap-4";
const lede = "mt-4 text-[17px] leading-[1.5] text-white/85 md:text-lg";
const num = "mb-4 font-display text-[13px] font-bold tabular-nums text-[var(--red)]";

const tabs = [
  { id: "story", label: "Story" },
  { id: "video", label: "Video" },
  { id: "writing", label: "Writing" },
  { id: "tools", label: "Tools" },
  { id: "contact", label: "Contact" },
];

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  jobTitle: site.role,
  address: { "@type": "PostalAddress", addressLocality: "Lagos", addressCountry: "NG" },
  sameAs: Object.values(site.links),
};

export default async function Home() {
  const [{ latest, episodes }, writing, repos] = await Promise.all([getVideos(), getWriting(), getRepos()]);
  const lead = latest[0] ?? episodes[episodes.length - 1];
  // YouTube uploads outside the series, plus hand-picked video posts from X, newest first.
  const shown = [
    ...latest.map((v) => ({ id: v.id, title: v.title, thumb: v.thumb, source: "youtube" as const, date: v.published.slice(0, 10) })),
    ...xVideos.map((v) => ({ id: v.id, title: v.title, thumb: v.poster, source: "x" as const, tag: "X", date: v.date })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const tools = repos.slice(0, 6);
  const pieces = writing.slice(0, 10);

  return (
    <div className="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <DeskMount
        thumb={lead ? `/_next/image?url=${encodeURIComponent(lead.thumb)}&w=1920&q=75` : null}
        title={lead?.title ?? ""}
        headline={writing[0]?.title ?? ""}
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

        <section id="video" data-shot data-tab="1" className={tray}>
          <div className={trayCard}>
            <div className={trayHead}>
              <div>
                <p className={num}>04</p>
                <h2 className={h2}>I show it.</h2>
              </div>
              <div className="flex gap-2">
                <a className="chip" href={site.links.youtube} {...ext}>YouTube ↗</a>
                <a className="chip" href={`${site.links.x}/media`} {...ext}>X ↗</a>
              </div>
            </div>
            <Reel label="Latest videos" items={shown} />
          </div>
        </section>

        <section id="series" data-shot data-tab="1" className={tray}>
          <div className={trayCard}>
            <div className={trayHead}>
              <div>
                <p className={num}>05</p>
                <h2 className={h2}>{site.series.name}</h2>
              </div>
              <a className="chip" href={site.series.url} {...ext}>bringaihome.xyz ↗</a>
            </div>
            <Reel label="Bring AI Home episodes" items={episodes.map((e) => ({ id: e.id, title: e.lesson, thumb: e.thumb, tag: String(e.number).padStart(2, "0") }))} />
          </div>
        </section>

        <section id="writing" data-shot data-tab="2" className={tray}>
          <div className={trayCard}>
            <div className={trayHead}>
              <div>
                <p className={num}>06</p>
                <h2 className={h2}>I write it down.</h2>
              </div>
              <a className="chip" href={site.links.hashnode} {...ext}>All writing ↗</a>
            </div>
            <div className="rail">
              {pieces.map((w) => (
                <Flip
                  key={w.url}
                  front={
                    <>
                      <span className="font-serif text-[13px] font-bold tracking-[-.02em]">The Daniel Post</span>
                      <span className="mt-3 block border-t-2 border-double border-current pt-3 font-serif text-[1.35rem] font-bold leading-[1.12] tracking-[-.02em]">{w.title}</span>
                      <span className="mt-auto font-display text-[12.5px] font-semibold tabular-nums opacity-60">{monthYear(w.date)}</span>
                    </>
                  }
                  back={
                    <>
                      <span className="text-[15px] leading-snug text-white/85">{w.summary || w.title}</span>
                      <a className="chip chip-solid mt-auto self-start" href={w.url} {...(w.external ? ext : {})}>Read →</a>
                    </>
                  }
                />
              ))}
            </div>
          </div>
        </section>

        <section id="tools" data-shot data-tab="3" className={tray}>
          <div className={trayCard}>
            <div className={trayHead}>
              <div>
                <p className={num}>07</p>
                <h2 className={h2}>I build it.</h2>
              </div>
              <a className="chip" href={site.links.github} {...ext}>All repos ↗</a>
            </div>
            <div className="rail">
              {repos.slice(0, 10).map((r) => (
                <article key={r.name} className="tool">
                  <p className="font-display text-xl font-extrabold tracking-[-.03em]">{r.name}</p>
                  <p className="mt-2 line-clamp-4 text-[14.5px] leading-snug text-white/70">{r.description}</p>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    {r.homepage ? <a className="chip chip-solid" href={r.homepage} {...ext}>Live ↗</a> : null}
                    <a className="chip" href={r.url} {...ext}>Code ↗</a>
                    {r.language ? <span className="ml-auto font-display text-[12.5px] font-semibold text-white/55">{r.language}</span> : null}
                  </div>
                </article>
              ))}
            </div>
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
