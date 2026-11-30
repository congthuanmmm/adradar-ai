import Link from "next/link";
import Header from "@/components/Header";
import type { Page } from "@/lib/marketing";

export default function PageView({ page, kicker, related }: { page: Page; kicker: string; related: { href: string; label: string }[] }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">{kicker} · {page.name}</p>
        <h1 className="mt-4 max-w-4xl text-[clamp(2.2rem,5vw,4.2rem)] font-bold leading-[1.02] text-ink">{page.title}</h1>
        <p className="mt-5 max-w-2xl text-lg text-zinc-600">{page.lead}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/login?mode=signup&next=${encodeURIComponent(page.cta[0])}`} className="btn-grad rounded-full px-6 py-3 font-semibold">{page.cta[1]} →</Link>
          <Link href="/pricing" className="rounded-full border border-white/15 px-6 py-3 font-semibold transition-colors duration-150 hover:border-cyan/60 hover:text-cyan">See pricing</Link>
        </div>
        <p className="mt-3 text-xs text-zinc-500">3 free searches + 2 AI teardowns. No card required.</p>
        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {page.points.map(([t, d], i) => (
            <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <span className="font-display text-sm text-cyan">0{i + 1}</span>
              <h2 className="mt-2 text-xl font-semibold">{t}</h2>
              <p className="mt-2 text-zinc-600">{d}</p>
            </div>
          ))}
        </div>
        <nav aria-label="Related" className="mt-16 border-t border-white/10 pt-8">
          <p className="text-sm font-semibold text-zinc-500">Explore more</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {related.map((r) => (
              <Link key={r.href} href={r.href} className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-600 transition-colors duration-150 hover:border-cyan/50 hover:text-ink">{r.label}</Link>
            ))}
          </div>
        </nav>
      </main>
    </>
  );
}
