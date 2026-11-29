"use client";

import { useRef } from "react";
import { useScrollProgress } from "@/lib/hooks/useScrollProgress";

const ROW = ["Find", "Tear down", "Brief", "Ship", "Scale"];

/** Two giant text rows that slide in opposite directions as the page scrolls. */
export default function ScrollBand() {
  const ref = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, (r, vh) => (vh - r.top) / (vh + r.height), (p) => {
    if (a.current) a.current.style.transform = `translate3d(${-10 - p * 30}%, 0, 0)`;
    if (b.current) b.current.style.transform = `translate3d(${-40 + p * 30}%, 0, 0)`;
  });
  const row = (outline: boolean) =>
    Array.from({ length: 3 }, () => ROW).flat().map((w, i) => (
      <span key={i} className={`shrink-0 px-6 ${outline ? "band-outline" : "text-grad"}`}>
        {w}<span className="ml-12 text-zinc-500/40">✦</span>
      </span>
    ));
  return (
    <div ref={ref} aria-hidden className="pointer-events-none select-none overflow-hidden py-16 font-display text-[clamp(3rem,9vw,8rem)] font-bold uppercase leading-none tracking-[-0.03em]">
      <div ref={a} className="flex whitespace-nowrap will-change-transform" style={{ transform: "translate3d(-10%,0,0)" }}>{row(false)}</div>
      <div ref={b} className="mt-4 flex whitespace-nowrap will-change-transform" style={{ transform: "translate3d(-40%,0,0)" }}>{row(true)}</div>
    </div>
  );
}
