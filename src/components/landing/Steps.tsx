"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  ["Find", "Running Meta ads and 14-day viral TikTok and Shorts for any product, in one feed scored for relevance.", "/images/walk-find.webp", "AdRadar search results with viral videos and running ads", 3484],
  ["Tear down", "AI watches the video and maps the hook, transcript, storyboard, pain points, objections and offer.", "/images/walk-teardown.webp", "AdRadar AI teardown with hook breakdown and storyboard", 3553],
  ["Brief", "Get hook variations, a shot-by-shot script, CTA and ad copy written for your own product.", "/images/walk-brief.webp", "AdRadar creative brief with hooks, script and ad copy", 2527],
] as const;

function Card({ step, n }: { step: (typeof STEPS)[number]; n: number }) {
  const [title, desc, src, alt, h] = step;
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting), { rootMargin: "-35% 0px -35% 0px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div className="lift h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur">
      <div ref={ref} tabIndex={0} aria-label={`${title} preview, focus to scroll`} className={`pan-frame relative outline-none focus-visible:ring-2 focus-visible:ring-cyan aspect-[4/3] overflow-hidden border-b border-white/10 ${playing ? "playing" : ""}`}>
        <Image src={src} alt={alt} width={900} height={h} sizes="(min-width: 768px) 33vw, 100vw" className="pan-img w-full" />
        <span className="pan-hint pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/15 bg-[rgba(7,7,12,0.7)] px-3 py-1 text-xs text-zinc-700 backdrop-blur transition-opacity duration-300">
          Hover to scroll
        </span>
      </div>
      <div className="p-6">
        <span className="font-display text-sm text-cyan">0{n + 1}</span>
        <h3 className="mt-1 font-display text-2xl font-bold">{title}</h3>
        <p className="mt-2 text-zinc-600">{desc}</p>
      </div>
    </div>
  );
}

export default function Steps() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.n))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
      <div className="hidden md:block">
        <ol className="sticky top-28 space-y-2">
          {STEPS.map(([title, desc], n) => (
            <li key={title}>
              <button
                type="button"
                onClick={() => items.current[n]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" })}
                aria-current={active === n ? "step" : undefined}
                className="group w-full rounded-2xl border border-transparent p-5 text-left transition-[background-color,border-color,opacity] duration-300 aria-[current=step]:border-white/10 aria-[current=step]:bg-white/[0.04] [&:not([aria-current])]:opacity-50 hover:opacity-100"
              >
                <span className="font-display text-sm text-cyan">0{n + 1}</span>
                <span className="mt-1 block font-display text-2xl font-bold">{title}</span>
                <span className="mt-2 block text-zinc-600">{desc}</span>
                <span aria-hidden className="mt-4 block h-0.5 overflow-hidden rounded-full bg-white/10">
                  <span className={`block h-full origin-left bg-gradient-to-r from-cyan to-violet transition-transform duration-500 ${active === n ? "scale-x-100" : "scale-x-0"}`} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <ol className="space-y-8 md:space-y-[30vh] md:pb-[10vh]">
        {STEPS.map((step, n) => (
          <li key={step[0]} ref={(el) => { items.current[n] = el; }} data-n={n} className="reveal">
            <div className={`transition-opacity duration-500 ${active === n ? "md:opacity-100" : "md:opacity-40"}`}>
              <Card step={step} n={n} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
