import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { CASE_STUDIES } from "@/lib/caseStudies";

export const metadata: Metadata = {
  title: "Case studies",
  description: "Real products researched with AdRadar: running Meta ads, viral short videos and the hooks behind them.",
  alternates: { canonical: "/case-studies" },
};

export default function CaseStudiesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Case studies</p>
        <h1 className="mt-3 max-w-3xl text-[clamp(2.25rem,5vw,4rem)] font-[470] leading-[1.02]">
          Proof in the data, <span className="text-grad">product by product</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">Each study is one AdRadar search on a real product: what was running, what went viral, and what we would shoot next.</p>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CASE_STUDIES.map((c) => (
            <Link key={c.slug} href={`/case-studies/${c.slug}`} className="lift group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.imageAlt} loading="lazy" className="aspect-[16/10] w-full object-cover opacity-80" />
              <div className="p-6">
                <p className="text-xs uppercase tracking-wider text-zinc-500">{c.category}</p>
                <h2 className="mt-2 text-lg font-semibold leading-snug group-hover:text-cyan">{c.title}</h2>
                <p className="mt-3 text-sm text-zinc-600">{c.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
