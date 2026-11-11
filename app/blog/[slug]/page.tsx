import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getPost, posts } from "@/lib/posts";

export function generateStaticParams() { return posts.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const post=getPost((await params).slug); return post ? { title: post.title, description: post.dek, alternates: { canonical: `/blog/${post.slug}` }, openGraph: { type: "article", title: post.title, description: post.dek, publishedTime: new Date(post.date).toISOString(), authors: ["Daniel Asaboro"] } } : {}; }

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const post=getPost((await params).slug); if(!post) notFound();
  return <><SiteHeader/><main className="mx-auto max-w-[1500px] px-4 pb-20 sm:px-8"><article>
    <header className="border-b border-foreground py-8 sm:py-12"><div className="flex flex-wrap items-center justify-between gap-3 font-sans text-[10px] font-semibold uppercase tracking-[.14em]"><p>{post.category} · {post.issue}</p><p>{post.date} · {post.readTime}</p></div><h1 className="mt-8 max-w-[1300px] text-[clamp(3.4rem,9vw,9rem)] font-bold leading-[.84] tracking-[-.068em]">{post.title}</h1><p className="mt-8 max-w-4xl border-l-4 border-double border-foreground pl-5 text-lg leading-8 sm:text-2xl sm:leading-10">{post.dek}</p><p className="mt-8 font-sans text-[10px] font-semibold uppercase tracking-[.14em]">By Daniel Asaboro</p></header>
    <div className="grid py-10 lg:grid-cols-[220px_minmax(0,720px)_1fr] lg:gap-14"><aside className="mb-10 font-sans text-[10px] uppercase leading-5 tracking-[.12em] lg:mb-0"><p className="border-t border-foreground pt-3">Filed under<br/><strong>{post.category}</strong></p><Link href="/" className="ink-link mt-7 inline-flex min-h-10 items-center">← Home</Link></aside><div className="article-body text-[1.05rem] leading-[1.85] sm:text-[1.18rem]">{post.content.map((section,index)=><section key={index}>{section.heading&&<h2>{section.heading}</h2>}{section.paragraphs.map((p)=><p key={p}>{p}</p>)}{section.quote&&<blockquote>{section.quote}</blockquote>}</section>)}</div><aside className="mt-12 border-t border-foreground pt-4 lg:mt-0"><p className="font-sans text-[10px] font-bold uppercase tracking-[.14em]">About this paper</p><p className="mt-4 text-sm leading-6">Occasional notes on software, developer relations, technology, and what I am building.</p></aside></div>
  </article></main></>;
}
