import Link from "next/link";
import { DeskMount } from "@/components/desk/mount";
import { Linked, LiveDate, Player } from "@/components/home/client";
import { getRepos, getVideos, getWriting } from "@/lib/feeds";
import { site } from "@/lib/site";

export const revalidate = 3600;

const monthYear = (iso: string) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(iso));
const dayMonth = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
const ext = { target: "_blank", rel: "noreferrer" } as const;

const section = "flex min-h-[100svh] items-end px-4 pb-6 pt-[46svh] md:items-center md:px-12 md:py-28 lg:px-20";
const panel = "panel w-full md:max-w-[min(38vw,34rem)]";
const right = `${panel} md:ml-auto`;
const h2 = "font-display text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[.92] tracking-[-.045em]";
const row = "group flex items-baseline gap-4 border-t border-foreground/20 py-3 text-[15px] leading-snug md:text-base";
const meta = "shrink-0 font-display text-[13px] tabular-nums text-foreground/60";

export default async function Home() {
  const [{ latest, episodes }, writing, repos] = await Promise.all([getVideos(), getWriting(), getRepos()]);
  const lead = latest[0] ?? episodes[episodes.length - 1];
  const moreVideos = latest.slice(1, 4);
  const tools = repos.slice(0, 6);
  const pieces = writing.slice(0, 6);

  return (
    <>
      <DeskMount
        thumb={lead ? `/_next/image?url=${encodeURIComponent(lead.thumb)}&w=1080&q=75` : null}
        tapes={episodes.length || 11}
        cartridges={tools.length || 6}
        headline={pieces[0]?.title ?? ""}
      />

      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-4 font-display text-[13px] font-semibold md:px-12 lg:px-20">
        <a href="#top" className="tracking-[-.01em]">{site.name}</a>
        <nav aria-label="Sections" className="hidden gap-6 md:flex">
          <a className="ink-link" href="#video">Video</a>
          <a className="ink-link" href="#series">Series</a>
          <a className="ink-link" href="#writing">Writing</a>
          <a className="ink-link" href="#tools">Tools</a>
          <a className="ink-link" href="#contact">Contact</a>
        </nav>
        <span className="tabular-nums text-foreground/70"><LiveDate /></span>
      </header>

      <main className="relative z-10">
        <section id="top" data-shot data-side="none" className="flex min-h-[100svh] items-end px-4 pb-6 pt-[46svh] md:px-12 md:pb-14 lg:px-20">
          <div className="panel w-full">
            <h1 className="font-display text-[clamp(3.6rem,11.6vw,13rem)] font-extrabold leading-[.82] tracking-[-.065em] md:whitespace-nowrap">
              Daniel<br className="md:hidden" /> Asaboro
            </h1>
            <div className="mt-5 flex flex-col gap-4 md:mt-6 md:flex-row md:items-baseline md:justify-between">
              <p className="font-display text-lg font-semibold md:text-xl">
                {site.role} <span className="text-[var(--red)]">●</span> {site.city}
              </p>
              <p className="text-lg leading-snug md:text-xl">{site.line}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 font-display text-[15px] font-semibold">
                <a className="ink-link" href={site.links.youtube} {...ext}>YouTube ↗</a>
                <a className="ink-link" href={site.links.x} {...ext}>X ↗</a>
                <a className="ink-link" href={site.links.github} {...ext}>GitHub ↗</a>
              </div>
            </div>
          </div>
        </section>

        <section id="video" data-shot data-side="left" className={section}>
          <div className={panel}>
            <h2 className={h2}>Video</h2>
            {lead ? (
              <div className="mt-6 flex flex-col gap-4 md:flex-col-reverse md:gap-6">
                <Player id={lead.id} title={lead.title} thumb={lead.thumb} />
                <p className="text-xl font-bold leading-tight md:text-3xl md:leading-[1.1]">{lead.title}</p>
              </div>
            ) : null}
            <div className="mt-6 md:mt-8">
              {moreVideos.map((v) => (
                <a key={v.id} href={v.url} {...ext} className={row}>
                  <span className="flex-1 group-hover:underline">{v.title}</span>
                  <span className={meta}>{dayMonth(v.published)}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="series" data-shot data-side="left" className={section}>
          <div className={panel}>
            <h2 className={h2}>{site.series.name}</h2>
            <div className="mt-6">
              {episodes.map((e, i) => (
                <Linked key={e.id} kind="tape" index={i} href={e.url} className={`${row} py-2.5`}>
                  <span className={`${meta} w-7 text-[var(--red)]`}>{String(e.number).padStart(2, "0")}</span>
                  <span className="flex-1 group-hover:underline">{e.lesson}</span>
                </Linked>
              ))}
            </div>
            <a className="ink-link mt-6 inline-block font-display text-[15px] font-semibold" href={site.series.url} {...ext}>bringaihome.xyz ↗</a>
          </div>
        </section>

        <section id="writing" data-shot data-side="right" className={section}>
          <div className={right}>
            <h2 className={`${h2} font-serif tracking-[-.06em]`}>The Daniel Post</h2>
            <div className="mt-6">
              {pieces.map((w) =>
                w.external ? (
                  <a key={w.url} href={w.url} {...ext} className={row}>
                    <span className="flex-1 font-serif group-hover:underline">{w.title}</span>
                    <span className={meta}>{monthYear(w.date)}</span>
                  </a>
                ) : (
                  <Link key={w.url} href={w.url} className={row}>
                    <span className="flex-1 font-serif group-hover:underline">{w.title}</span>
                    <span className={meta}>{monthYear(w.date)}</span>
                  </Link>
                ),
              )}
            </div>
            <a className="ink-link mt-6 inline-block font-display text-[15px] font-semibold" href={site.links.hashnode} {...ext}>All writing ↗</a>
          </div>
        </section>

        <section id="tools" data-shot data-side="left" className={section}>
          <div className={panel}>
            <h2 className={h2}>Tools</h2>
            <div className="mt-6">
              {tools.map((r, i) => (
                <Linked key={r.name} kind="cartridge" index={i} href={r.homepage ?? r.url} className={`${row} flex-col gap-1`}>
                  <span className="font-display text-lg font-bold tracking-[-.02em] group-hover:underline">{r.name}</span>
                  <span className="line-clamp-2 text-[15px] text-foreground/75">{r.description}</span>
                </Linked>
              ))}
            </div>
            <a className="ink-link mt-6 inline-block font-display text-[15px] font-semibold" href={site.links.github} {...ext}>All repos ↗</a>
          </div>
        </section>

        <section id="contact" data-shot data-side="right" className={section}>
          <div className={right}>
            <h2 className={h2}>Say hello</h2>
            <div className="mt-6 font-display text-2xl font-bold tracking-[-.03em] md:text-3xl">
              <a className={row} href={site.links.x} {...ext}><span className="flex-1 group-hover:underline">X</span><span className={meta}>@DisturbedCoin</span></a>
              <a className={row} href={site.links.youtube} {...ext}><span className="flex-1 group-hover:underline">YouTube</span></a>
              <a className={row} href={site.links.github} {...ext}><span className="flex-1 group-hover:underline">GitHub</span></a>
              <a className={row} href={site.links.linkedin} {...ext}><span className="flex-1 group-hover:underline">LinkedIn</span></a>
              <Link className={row} href="/about"><span className="flex-1 group-hover:underline">About</span></Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
