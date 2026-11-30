"use client";

import { useEffect, useState } from "react";

export type StepState = "idle" | "loading" | "done" | "error";
export type Step = { key: string; label: string; state: StepState; count?: number; note?: string };

const DOT: Record<StepState, string> = { idle: "bg-zinc-300", loading: "bg-cyan", done: "bg-green-500", error: "bg-red-500" };
const LOADING_LINES = ["Searching Meta Ad Library…", "Scanning TikTok, Shorts and Reels…", "Collecting 7-day viral videos…", "Scoring relevance with AI…"];

export default function SearchProgress({ steps, started, ended, summary }: { steps: Step[]; started: number; ended: number | null; summary: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [ended]);
  const secs = Math.max(0, Math.round(((ended ?? now) - started) / 1000));
  const finished = steps.filter((s) => s.state === "done" || s.state === "error").length;
  const pct = ended ? 100 : Math.max(4, Math.round((finished / steps.length) * 100));
  const failed = steps.some((s) => s.state === "error");

  return (
    <div className={`mt-4 rounded-lg border p-3 text-sm ${ended ? (failed ? "border-amber-500/30 bg-amber-500/10" : "border-green-500/30 bg-green-500/10") : "border-zinc-200 bg-surface"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">
          {ended ? (failed ? `Search finished with some sources missing · ${summary} · ${secs}s` : `Search complete · ${summary} · ${secs}s`) : `${LOADING_LINES[Math.floor(secs / 4) % LOADING_LINES.length]} ${secs}s`}
        </span>
        {!ended && <span className="text-xs text-zinc-500">usually 30–60s</span>}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200">
        <div className={`h-full rounded-full transition-all duration-500 ${ended ? (failed ? "bg-amber-500" : "bg-green-500") : "bg-cyan"}`} style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-700">
        {steps.map((s) => (
          <li key={s.key} className={s.state === "loading" ? "animate-pulse" : ""} title={s.note}>
            <span aria-hidden className={`mr-1.5 inline-block h-2 w-2 rounded-full align-middle ${DOT[s.state]}`} />
            {s.label}
            {s.state === "done" && s.count != null && <span className="ml-1 font-medium">✓ {s.count}</span>}
            {s.note && <span className="ml-1 text-zinc-500">({s.note})</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
