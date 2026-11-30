"use client";

import Link from "next/link";
import { useRef } from "react";
import { CASE_STUDIES } from "@/lib/caseStudies";

export default function CaseStudies() {
  const track = useRef<HTMLDivElement>(null);
  const move = (d: number) => {
    const t = track.current;
    if (!t) return;
    const card = t.querySelector("a");
    t.scrollBy({ left: d * ((card?.clientWidth ?? 360) + 20), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section aria-labelledby="cases-title" className="mx-auto max-w-6xl px-4 py-24">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Case studies</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h2 id="cases-title" className="max-w-2xl text-4xl font-[470] md:text-5xl">
          What one search <span className="text-grad">turned up</span>
        </h2>
        <Link href="/case-studies" className="rounded-full border border-white/15 px-5 py-2.5 text-sm transition-colors hover:bg-white/10">All case studies</Link>
      </div>
      <p className="mt-4 max-w-2xl text-zinc-600">Real products researched with AdRadar in November 2026. Every number comes from a live scan.</p>

      <div ref={track} className="-mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-4 px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CASE_STUDIES.map((c) => (
          <Link key={c.slug} href={`/case-studies/${c.slug}`} className="lift group flex w-[85%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] sm:w-[380px]">
            <div className="relative aspect-[16/10] overflow-hidden bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.imageAlt} loading="lazy" className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs backdrop-blur">{c.category}</span>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-lg font-semibold leading-snug transition-colors group-hover:text-cyan">{c.title}</h3>
              <p className="mt-3 text-sm text-zinc-600">{c.summary}</p>
              <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                {c.metrics.slice(0, 2).map((m) => (
                  <div key={m.label}>
                    <dt className="text-xs text-zinc-500">{m.label}</dt>
                    <dd className="mt-0.5 text-xl font-semibold tabular-nums">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" aria-label="Previous case study" onClick={() => move(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition-colors hover:bg-white/10">‹</button>
        <button type="button" aria-label="Next case study" onClick={() => move(1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition-colors hover:bg-white/10">›</button>
      </div>
    </section>
  );
}
