import Link from "next/link";

export function SiteHeader() {
  return <header className="font-sans uppercase tracking-[.13em]">
    <div className="mx-auto flex max-w-[1500px] items-center justify-between border-b border-foreground px-4 py-2 text-[10px] sm:px-8 sm:text-xs">
      <p>Sunday, July 12, 2026</p><p className="hidden sm:block">Lagos, Nigeria · Digital Edition</p><p>Vol. I</p>
    </div>
    <div className="mx-auto max-w-[1500px] px-4 sm:px-8"><Link href="/" className="block py-5 text-center font-serif text-[clamp(3rem,10vw,9.5rem)] font-bold leading-[.72] tracking-[-.075em] normal-case focus-visible:outline-offset-8">The Daniel Post</Link></div>
    <nav aria-label="Primary navigation" className="rule-double border-b border-foreground">
      <div className="mx-auto flex min-h-11 max-w-[1500px] items-center justify-start gap-1 overflow-x-auto px-4 text-[10px] sm:justify-center sm:gap-5 sm:text-xs">
        <Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/">Front Page</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/#software">Software</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/#devrel">DevRel</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/#ai-tools">AI &amp; Tools</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/#building">Building</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/#writing">Writing</Link><Link className="ink-link flex min-h-10 shrink-0 items-center px-2" href="/about">About</Link><a className="ink-link flex min-h-10 shrink-0 items-center px-2" href="https://github.com/danielAsaboro" target="_blank" rel="noreferrer">GitHub ↗</a>
      </div>
    </nav>
  </header>;
}
