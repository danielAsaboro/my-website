import Link from "next/link";
import { site } from "@/lib/site";

// Header for the inner pages (About, essays). The home page has its own.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-8">
      <Link href="/" className="chip">{site.name}</Link>
      <nav aria-label="Primary navigation" className="island">
        <Link className="island-tab" href="/#video">Video</Link>
        <Link className="island-tab" href="/#writing">Writing</Link>
        <Link className="island-tab" href="/#tools">Tools</Link>
        <Link className="island-tab" href="/about">About</Link>
      </nav>
    </header>
  );
}
