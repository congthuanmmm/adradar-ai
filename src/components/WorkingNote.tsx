"use client";

import { useEffect, useState } from "react";

/** Elapsed time, the current stage and a typical duration for long AI jobs that return in one response. */
export default function WorkingNote({ stages, typical }: { stages: string[]; typical: number }) {
  const [start] = useState(() => Date.now());
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs(Math.round((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, [start]);
  const i = Math.min(stages.length - 1, Math.floor((secs / typical) * stages.length));
  const pct = Math.min(95, Math.round((secs / typical) * 100));
  return (
    <div role="status" className="rounded-lg border border-zinc-200 bg-surface p-3 text-sm">
      <div className="flex justify-between gap-2"><span>{stages[i]}…</span><span className="text-xs text-zinc-500">{secs}s · usually ~{typical}s</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-200"><div className="h-full rounded-full bg-cyan transition-all duration-1000" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
