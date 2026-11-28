"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  ["Find", "Search any product. Get running Meta ads and the last 14 days of viral TikTok and Shorts in one feed, scored for relevance."],
  ["Tear down", "AI watches the video: transcript, hook, pain points, objections, offer, angle and a shot-by-shot storyboard."],
  ["Brief", "Turn it into a creative brief with three hooks, a script, a shot list and ad copy for your creator."],
] as const;

function Visual({ step }: { step: number }) {
  if (step === 0)
    return (
      <div className="w-full space-y-3">
        {[
          ["meta", "Posture corrector · 3 variants", "Scaling · 21d"],
          ["tiktok", "1.2M views · 4 days ago", "84k views/day"],
          ["youtube", "Shorts · 640k views", "9.1% engagement"],
        ].map(([logo, title, chip]) => (
          <div key={logo} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <span className="h-5 w-5 shrink-0 bg-ink" style={{ mask: `url(/logos/${logo}.svg) center/contain no-repeat`, WebkitMask: `url(/logos/${logo}.svg) center/contain no-repeat` }} />
            <span className="min-w-0 flex-1 truncate text-sm text-zinc-700">{title}</span>
            <span className="shrink-0 rounded-full bg-cyan/10 px-2.5 py-0.5 text-xs text-cyan">{chip}</span>
          </div>
        ))}
      </div>
    );
  if (step === 1)
    return (
      <div className="w-full text-center">
        <div className="flex h-32 items-end justify-center gap-2">
          {[40, 80, 55, 95, 60, 75, 45].map((h, n) => (
            <i
              key={n}
              className="block w-3 origin-bottom rounded-full bg-gradient-to-t from-violet to-cyan"
              style={{ height: `${h}%`, animation: `eq 1.2s ease-in-out ${n * 0.12}s infinite` }}
            />
          ))}
        </div>
        <p className="mt-6 font-display text-4xl font-bold">
          Hook score <span className="text-grad">92</span>
        </p>
        <p className="mt-2 text-sm text-zinc-600">Problem shown in the first 1.5s, product reveal at 3s</p>
      </div>
    );
  return <Image src="/images/storyboard.webp" alt="Storyboard frames for a product video" width={1600} height={900} className="w-full rounded-xl object-cover" />;
}

export default function Steps() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.intersectionRatio >= 0.6 && setActive(Number((e.target as HTMLElement).dataset.step))),
      { threshold: 0.6, rootMargin: "-15% 0px -15% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="grid gap-12 md:grid-cols-2">
      <ol className="space-y-6 md:space-y-[30vh] md:py-[15vh]">
        {STEPS.map(([t, d], n) => (
          <li
            key={t}
            ref={(el) => {
              refs.current[n] = el;
            }}
            data-step={n}
            className={`border-l-2 pl-6 transition-[opacity,border-color] duration-500 ${active === n ? "border-cyan opacity-100" : "border-white/10 md:opacity-40"}`}
          >
            <span className="font-display text-sm text-cyan">0{n + 1}</span>
            <h3 className="mt-1 font-display text-3xl font-bold">{t}</h3>
            <p className="mt-3 max-w-md text-lg text-zinc-600">{d}</p>
          </li>
        ))}
      </ol>
      <div className="hidden md:block">
        <div className="sticky top-[20vh] flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur">
          <div key={active} className="w-full animate-[fadeUp_.5s_ease-out]">
            <Visual step={active} />
          </div>
        </div>
      </div>
    </div>
  );
}
