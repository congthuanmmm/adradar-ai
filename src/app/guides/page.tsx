import Link from "next/link";
import Header from "@/components/Header";
import { entries } from "@/lib/content";
import { GUIDES } from "@/lib/marketing";
import { ogImage } from "@/lib/seo";

const title = "Ad Research Guides for Media Buyers and Dropshippers";
const description = "Practical guides on finding winning products in the Meta Ad Library, 7-day viral video research, writing hooks, creative briefs and competitor monitoring.";
export const metadata = { title, description, alternates: { canonical: "/guides" }, openGraph: { title, description, url: "/guides", images: [ogImage(title)] } };

export default function Guides() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Guides</p>
        <h1 className="mt-4 text-[clamp(2.2rem,5vw,4rem)] font-bold leading-none">Learn ad research that works</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">Short, practical playbooks from finding a product to briefing your creators.</p>
        <div className="mt-10 grid gap-4">
          {entries("guides").map((e) => (
            <Link key={e.slug} href={`/guides/${e.slug}`} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-150 hover:border-cyan/50">
              <h2 className="text-xl font-semibold group-hover:text-cyan">{e.title}</h2>
              <p className="mt-1 text-zinc-600">{e.description}</p>
            </Link>
          ))}
          {GUIDES.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-150 hover:border-cyan/50">
              <p className="text-xs text-zinc-500">{g.minutes} min read</p>
              <h2 className="mt-1 text-xl font-semibold group-hover:text-cyan">{g.title}</h2>
              <p className="mt-1 text-zinc-600">{g.desc}</p>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
