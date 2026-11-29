"use client";

import Link from "next/link";
import { useRef } from "react";
import { useScrollProgress } from "@/lib/hooks/useScrollProgress";

type Kind = "radar" | "bars" | "scan" | "type" | "stack" | "pulse" | "code";

const FEATURES: { title: string; desc: string; href: string; kind: Kind }[] = [
  { title: "Ad search", desc: "Every running Meta ad for a product, with days running, variants and a Scaling signal.", href: "/features/ad-search", kind: "radar" },
  { title: "Viral finder", desc: "TikTok, Shorts, Instagram and Facebook Reels from the last 14 days, ranked by momentum.", href: "/features/viral-finder", kind: "bars" },
  { title: "AI teardown", desc: "Hook, transcript, storyboard, objections and offer, mapped second by second.", href: "/features/ai-teardown", kind: "scan" },
  { title: "Creative brief", desc: "Hook variations, a shot list and ad copy written for your product.", href: "/features/creative-brief", kind: "type" },
  { title: "Swipe boards", desc: "Save winners, share a public link, export to CSV.", href: "/features/swipe-boards", kind: "stack" },
  { title: "Watchlist", desc: "Follow competitors and get an alert when they launch a new batch of ads.", href: "/features/watchlist", kind: "pulse" },
  { title: "API + MCP", desc: "Search and tear down from Claude, ChatGPT, Cursor or your own scripts.", href: "/developers", kind: "code" },
];

function Graphic({ kind }: { kind: Kind }) {
  switch (kind) {
    case "radar":
      return (
        <div className="relative mx-auto aspect-square w-40">
          {[1, 0.66, 0.33].map((s) => <span key={s} className="absolute inset-0 m-auto rounded-full border border-cyan/25" style={{ width: `${s * 100}%`, height: `${s * 100}%` }} />)}
          <span className="mg-sweep absolute inset-0 rounded-full" />
          {[[22, 30], [64, 24], [70, 66], [34, 70]].map(([x, y], i) => <span key={i} className="mg-blip absolute h-2 w-2 rounded-full bg-cyan" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.6}s` }} />)}
        </div>
      );
    case "bars":
      return (
        <div className="mx-auto flex h-40 w-48 items-end gap-2">
          {[30, 45, 38, 62, 55, 80, 100].map((h, i) => <span key={i} className="mg-bar flex-1 rounded-t bg-gradient-to-t from-violet to-cyan" style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }} />)}
        </div>
      );
    case "scan":
      return (
        <div className="relative mx-auto h-40 w-52 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex h-full items-center gap-[3px]">
            {Array.from({ length: 34 }, (_, i) => <span key={i} className="mg-wave w-1 rounded-full bg-violet/70" style={{ height: `${20 + ((i * 37) % 70)}%`, animationDelay: `${(i % 9) * 0.1}s` }} />)}
          </div>
          <span className="mg-playhead absolute inset-y-2 w-0.5 bg-cyan shadow-[0_0_12px_2px_rgba(56,232,208,0.6)]" />
        </div>
      );
    case "type":
      return (
        <div className="mx-auto w-52 space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          {[92, 70, 84, 55].map((w, i) => <span key={i} className="mg-line block h-2.5 rounded-full bg-gradient-to-r from-cyan/80 to-violet/60" style={{ width: `${w}%`, animationDelay: `${i * 0.5}s` }} />)}
        </div>
      );
    case "stack":
      return (
        <div className="relative mx-auto h-40 w-36">
          {[0, 1, 2].map((i) => <span key={i} className="mg-card absolute inset-0 rounded-xl border border-white/15 bg-gradient-to-br from-white/10 to-white/[0.02]" style={{ animationDelay: `${i * -1.2}s` }} />)}
        </div>
      );
    case "pulse":
      return (
        <div className="relative mx-auto grid h-40 w-40 place-items-center">
          {[0, 1, 2].map((i) => <span key={i} className="mg-ring absolute h-16 w-16 rounded-full border-2 border-cyan/50" style={{ animationDelay: `${i * 0.8}s` }} />)}
          <span className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-cyan to-violet text-2xl">🔔</span>
        </div>
      );
    case "code":
      return (
        <pre className="mx-auto w-56 overflow-hidden rounded-xl border border-white/10 bg-black/40 p-4 text-left font-mono text-[11px] leading-5 text-zinc-700">
          <span className="text-violet">POST</span> /api/mcp{"\n"}
          {"{"} <span className="text-cyan">&quot;tool&quot;</span>: &quot;teardown_item&quot; {"}"}{"\n"}
          <span className="text-zinc-500">→ hook, offer, formula</span>
          <span className="mg-caret ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 bg-cyan" />
        </pre>
      );
  }
}

/** Pinned section that scrolls its feature cards horizontally as the page scrolls vertically. */
export default function FeatureRail() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useScrollProgress(section, (r, vh) => -r.top / Math.max(1, r.height - vh), (p) => {
    const t = track.current;
    if (!t) return;
    const max = Math.max(0, t.scrollWidth - t.parentElement!.clientWidth);
    t.style.transform = `translate3d(${-p * max}px, 0, 0)`;
    if (bar.current) bar.current.style.transform = `scaleX(${p})`;
  });

  return (
    <section ref={section} aria-labelledby="rail-title" className="rail relative h-[360vh]">
      <div className="rail-pin sticky top-0 flex h-[100dvh] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4">
          <h2 id="rail-title" className="text-4xl font-bold md:text-5xl">Everything in <span className="text-grad">one workspace</span></h2>
          <p className="mt-3 max-w-prose text-lg text-zinc-600">Seven tools that hand off to each other, from first search to the brief your creator shoots.</p>
        </div>
        <div className="rail-view mt-10 w-full overflow-hidden">
          <div ref={track} className="rail-track flex w-max gap-5 px-[max(1rem,calc((100vw-72rem)/2+1rem))] will-change-transform">
            {FEATURES.map((f, i) => (
              <Link key={f.title} href={f.href} className="lift group flex w-[78vw] max-w-[360px] shrink-0 snap-start flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur md:w-[340px]">
                <div className="grid h-48 place-items-center"><Graphic kind={f.kind} /></div>
                <span className="mt-4 font-display text-sm text-cyan">0{i + 1}</span>
                <h3 className="mt-1 font-display text-2xl font-bold transition-colors group-hover:text-cyan">{f.title}</h3>
                <p className="mt-2 text-zinc-600">{f.desc}</p>
              </Link>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-8 w-full max-w-6xl px-4">
          <span aria-hidden className="block h-0.5 overflow-hidden rounded-full bg-white/10">
            <span ref={bar} className="block h-full origin-left scale-x-0 bg-gradient-to-r from-cyan to-violet" />
          </span>
        </div>
      </div>
    </section>
  );
}
