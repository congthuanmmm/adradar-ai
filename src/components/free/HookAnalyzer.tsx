"use client";

import { useState } from "react";
import { ErrorBox, Unlock, useFreeTool } from "@/components/free/shared";
import { fmt } from "@/components/format";

type Res = {
  stats: { platform: "tiktok" | "youtube"; title?: string; creator?: string; thumbnail?: string; views?: number; likes?: number; comments?: number; viewsPerDay?: number; engagementRate?: number };
  analysis: { visual_hook: string; verbal_hook: string; on_screen_text: string; hook_type: string; score: number; why_it_works: string[]; improve: string[]; rewrite_hooks: string[] };
  locked: number;
};

const grade = (s: number) => (s >= 80 ? ["🔥", "text-green-600"] : s >= 60 ? ["😎", "text-lime-600"] : s >= 40 ? ["🤔", "text-amber-600"] : ["💀", "text-red-600"]);

export default function HookAnalyzer() {
  const [url, setUrl] = useState("");
  const { data, error, loading, run, signedIn } = useFreeTool<Res>("/api/free/hook-analyzer");
  const a = data?.analysis;
  const s = data?.stats;
  const [icon, color] = grade(a?.score ?? 0);
  return (
    <div className="space-y-6">
      <form onSubmit={(e) => (e.preventDefault(), run({ url }))} className="flex gap-2">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.tiktok.com/@creator/video/… or youtube.com/shorts/…" className="flex-1 rounded-md border border-zinc-300 px-3 py-2" />
        <button disabled={loading || !url.trim()} className="rounded-md bg-indigo-600 px-5 py-2 font-medium text-white disabled:opacity-50">
          {loading ? "Watching… 🧐" : "Analyze hook"}
        </button>
      </form>
      {loading && <p className="text-sm text-zinc-500">The AI is watching the video. This usually takes 20–60s.</p>}
      <ErrorBox error={error} />
      {a && s && (
        <>
          <div className="flex gap-4 rounded-lg border border-zinc-200 bg-white p-4">
            {s.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.thumbnail} alt="" referrerPolicy="no-referrer" className="h-40 w-28 shrink-0 rounded object-cover" />
            )}
            <div className="flex-1 text-sm">
              <div className={`text-4xl font-bold ${color}`}>{icon} {a.score}<span className="text-lg text-zinc-400">/100</span></div>
              <div className="mt-1 text-zinc-500">Hook type: <span className="font-medium text-zinc-800">{a.hook_type}</span></div>
              {s.title && <p className="mt-2 line-clamp-2">{s.title}</p>}
              {s.views != null && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-700">
                  <span>▶ {fmt(s.views)}</span><span>♥ {fmt(s.likes)}</span><span>💬 {fmt(s.comments)}</span>
                  <span className="rounded bg-indigo-50 px-2 text-indigo-700">{fmt(s.viewsPerDay)} views/day</span>
                  <span className="rounded bg-indigo-50 px-2 text-indigo-700">{((s.engagementRate ?? 0) * 100).toFixed(1)}% engagement</span>
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {([["👀 Visual hook", a.visual_hook], ["🗣️ Spoken hook", a.verbal_hook || "No speech"], ["🔤 On-screen text", a.on_screen_text || "None"]] as const).map(([k, v]) => (
              <div key={k} className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
                <div className="font-medium">{k}</div>
                <p className="mt-1 text-zinc-700">{v}</p>
              </div>
            ))}
          </div>
          <section>
            <h2 className="mb-2 font-semibold">Why it works</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{a.why_it_works.map((w) => <li key={w}>{w}</li>)}</ul>
          </section>
          {a.improve.length > 0 && (
            <section>
              <h2 className="mb-2 font-semibold">How to improve</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{a.improve.map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
          )}
          {a.rewrite_hooks.length > 0 && (
            <section>
              <h2 className="mb-2 font-semibold">Rewritten hooks for your product</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{a.rewrite_hooks.map((w) => <li key={w}>&ldquo;{w}&rdquo;</li>)}</ul>
            </section>
          )}
          <Unlock locked={data.locked} what="improvement tips & rewritten hooks" signedIn={signedIn} />
        </>
      )}
    </div>
  );
}
