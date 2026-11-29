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
    <div className="h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur transition-colors duration-300 hover:border-cyan/40">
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
  return (
    <ol className="grid gap-6 md:grid-cols-3">
      {STEPS.map((step, n) => (
        <li key={step[0]} className="reveal" style={{ transitionDelay: `${n * 120}ms` }}>
          <Card step={step} n={n} />
        </li>
      ))}
    </ol>
  );
}
