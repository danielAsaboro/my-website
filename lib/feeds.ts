import { posts as essays } from "@/lib/posts";
import { site } from "@/lib/site";

const HOUR = 3600;

export type Video = { id: string; title: string; url: string; published: string; thumb: string };
export type Episode = Video & { number: number; app: string; lesson: string };
export type Writing = { title: string; url: string; date: string; external: boolean; summary: string };
export type Repo = { name: string; description: string; url: string; homepage: string | null; pushed: string; language: string | null };

async function text(url: string): Promise<string> {
  try {
    const res = await fetch(url, { next: { revalidate: HOUR }, headers: { "user-agent": "Mozilla/5.0 (site feed reader)" } });
    return res.ok ? await res.text() : "";
  } catch {
    return "";
  }
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text);

const pick = (block: string, tag: string) => decode(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");

export async function getVideos(): Promise<{ latest: Video[]; episodes: Episode[] }> {
  const xml = await text(`https://www.youtube.com/feeds/videos.xml?channel_id=${site.youtubeChannelId}`);
  const hidden: readonly string[] = site.hiddenVideoIds;
  const all: Video[] = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, entry]) => {
      const id = pick(entry, "yt:videoId");
      return { id, title: pick(entry, "title"), url: `https://www.youtube.com/watch?v=${id}`, published: pick(entry, "published"), thumb: `https://i.ytimg.com/vi/${id}/hq720.jpg` };
    })
    .filter((v) => v.id && !hidden.includes(v.id));

  const episodes: Episode[] = all
    .filter((v) => site.series.match.test(v.title))
    .map((v) => {
      const m = v.title.replace(site.series.match, "").trim().match(/^(.*?)\s*(\d+)\s*:\s*(.*)$/);
      return { ...v, app: m?.[1] ?? "", number: Number(m?.[2] ?? 0), lesson: m?.[3] ?? v.title };
    })
    .sort((a, b) => a.number - b.number);

  return { latest: all.filter((v) => !site.series.match.test(v.title)), episodes };
}

export async function getWriting(): Promise<Writing[]> {
  const feeds = await Promise.all(site.hashnodeFeeds.map(text));
  const external: Writing[] = feeds.flatMap((xml) =>
    [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => ({
      title: pick(item, "title"),
      url: pick(item, "link"),
      date: new Date(pick(item, "pubDate")).toISOString(),
      external: true,
      summary: clip(pick(item, "description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), 170),
    })),
  );
  const own: Writing[] = essays.map((p) => ({ title: p.title, url: `/blog/${p.slug}`, date: new Date(p.date).toISOString(), external: false, summary: clip(p.dek, 170) }));
  return [...own, ...external].filter((w) => w.title && w.url).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getRepos(): Promise<Repo[]> {
  try {
    const headers: Record<string, string> = { accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(`https://api.github.com/users/${site.githubUser}/repos?sort=pushed&type=owner&per_page=60`, { next: { revalidate: HOUR }, headers });
    if (!res.ok) return [];
    const hidden: readonly string[] = site.hiddenRepos;
    const data = (await res.json()) as Array<{ name: string; description: string | null; html_url: string; homepage: string | null; pushed_at: string; language: string | null; fork: boolean; archived: boolean }>;
    return data
      .filter((r) => !r.fork && !r.archived && r.description && !hidden.includes(r.name))
      .map((r) => ({ name: r.name, description: r.description ?? "", url: r.html_url, homepage: r.homepage || null, pushed: r.pushed_at, language: r.language }));
  } catch {
    return [];
  }
}
