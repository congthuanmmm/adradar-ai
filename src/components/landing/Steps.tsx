"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import MacCursor from "@/components/landing/MacCursor";

const STEPS = [
  ["Find", "Running Meta ads and 14-day viral TikTok, Shorts and Reels for any product, in one feed scored for relevance.", "/images/walk-find.webp", "AdRadar search results with viral videos and running ads", 3484],
  ["Tear down", "AI watches the video and maps the hook, transcript, storyboard, pain points, objections and offer.", "/images/walk-teardown.webp", "AdRadar AI teardown with hook breakdown and storyboard", 3553],
  ["Brief", "Get hook variations, a shot-by-shot script, CTA and ad copy written for your own product.", "/images/walk-brief.webp", "AdRadar creative brief with hooks, script and ad copy", 2527],
] as const;

function Card({ step, n }: { step: (typeof STEPS)[number]; n: number }) {
  const [title, desc, src, alt, h] = step;
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);

  // While the card is on screen the screenshot scrolls by itself, top to bottom and back, like a screen recording.
  useEffect(() => {
    const f = frame.current, i = img.current, c = cursor.current;
    if (!f || !i || !c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const DURATION = 7000;
    let raf = 0, t0 = 0, elapsed = 0;
    const draw = (now: number) => {
      const t = ((elapsed + now - t0) % (2 * DURATION)) / DURATION;
      const p = t < 1 ? t : 2 - t;
      const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      i.style.transform = `translate3d(0, ${-e * Math.max(0, i.offsetHeight - f.clientHeight)}px, 0)`;
      c.style.transform = `translate3d(${58 + 16 * Math.sin(p * Math.PI * 2 + n)}cqw, ${30 + 34 * p}cqh, 0)`;
      raf = requestAnimationFrame(draw);
    };
    let visible = false, hovered = false, focused = false;
    const sync = () => {
      const run = visible && !hovered && !focused;
      if (run && !raf) {
        t0 = performance.now();
        raf = requestAnimationFrame(draw);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        elapsed += performance.now() - t0;
      }
    };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { threshold: 0.4 });
    io.observe(f);
    // Hover or keyboard focus pauses the preview so it can be read.
    const enter = () => { hovered = true; sync(); }, leave = () => { hovered = false; sync(); };
    const on = () => { focused = true; sync(); }, off = () => { focused = false; sync(); };
    f.addEventListener("pointerenter", enter);
    f.addEventListener("pointerleave", leave);
    f.addEventListener("focusin", on);
    f.addEventListener("focusout", off);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      f.removeEventListener("pointerenter", enter);
      f.removeEventListener("pointerleave", leave);
      f.removeEventListener("focusin", on);
      f.removeEventListener("focusout", off);
    };
  }, [n]);

  return (
    <div className="lift h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur">
      <div ref={frame} tabIndex={0} aria-label={`${title} preview, hover or focus to pause`} className="pan-frame relative aspect-[4/3] overflow-hidden border-b border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-cyan">
        <div ref={img} className="pan-img will-change-transform">
          <Image src={src} alt={alt} width={900} height={h} sizes="(min-width: 768px) 50vw, 100vw" className="w-full" />
        </div>
        <div ref={cursor} className="pan-cursor absolute left-0 top-0 will-change-transform" style={{ transform: "translate3d(58cqw, 30cqh, 0)" }}>
          <MacCursor />
        </div>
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
