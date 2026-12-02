"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorBox, Unlock, useFreeTool } from "@/components/free/shared";
import { fmt } from "@/components/format";
import { HOOK_BRIEF_KEY, HOOK_BRIEF_PATH, type HookBriefSource } from "@/lib/hookBrief";
import { trackSeo } from "@/lib/seoEvents";

type Res = {
  stats: { platform: "tiktok" | "youtube"; title?: string; creator?: string; thumbnail?: string; views?: number; likes?: number; comments?: number; viewsPerDay?: number; engagementRate?: number };
  analysis: { visual_hook: string; verbal_hook: string; on_screen_text: string; hook_type: string; score: number; why_it_works: string[]; improve: string[]; rewrite_hooks: string[] };
  locked: number;
};

const grade = (s: number) => (s >= 80 ? ["Strong", "text-green-400"] : s >= 60 ? ["Good", "text-lime-600"] : s >= 40 ? ["Average", "text-amber-400"] : ["Weak", "text-red-400"]);

export default function HookAnalyzer() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [submittedUrl, setSubmittedUrl] = useState("");
  const [briefError, setBriefError] = useState<string | null>(null);
  const { data, error, loading, run, ready, signedIn } = useFreeTool<Res>("/api/free/hook-analyzer");
  const a = data?.analysis;
  const s = data?.stats;
  const [icon, color] = grade(a?.score ?? 0);

  useEffect(() => {
    if (data) trackSeo("brief", "result", "hook-analyzer");
  }, [data]);

  function analyze(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const video = url.trim();
    if (loading || !video) return;
    setSubmittedUrl(video);
    setBriefError(null);
    void run({ url: video });
  }

  function openBrief() {
    if (!a || !submittedUrl) return;
    const source: HookBriefSource = {
      video: submittedUrl,
      observation: a.improve[0] || a.why_it_works[0] || "",
      opening: a.rewrite_hooks[0] || "",
      visual: a.visual_hook,
    };
    try {
      sessionStorage.setItem(HOOK_BRIEF_KEY, JSON.stringify(source));
    } catch {
      setBriefError("Allow browser storage to carry this analysis into your brief, then try again.");
      return;
    }
    trackSeo("brief", "cta", "hook-analyzer");
    router.push(signedIn ? HOOK_BRIEF_PATH : `/login?mode=signup&next=${encodeURIComponent(HOOK_BRIEF_PATH)}`);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={analyze} className="flex gap-2">
        <input aria-label="TikTok or YouTube Shorts video link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.tiktok.com/@creator/video/… or youtube.com/shorts/…" className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
        <button disabled={loading || !url.trim()} className="shrink-0 rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">
          {loading ? "Analyzing…" : "Analyze hook"}
        </button>
      </form>
      {loading && <p className="text-sm text-zinc-500">The AI is watching the video. This usually takes 20–60s.</p>}
      <ErrorBox error={error} />
      {a && s && (
        <>
          <div className="flex gap-4 rounded-lg border border-zinc-200 bg-surface p-4">
            {s.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.thumbnail} alt="" referrerPolicy="no-referrer" className="h-40 w-28 shrink-0 rounded object-cover" />
            )}
            <div className="flex-1 text-sm">
              <div className={`text-4xl font-bold ${color}`}>{a.score}<span className="text-lg text-zinc-400">/100</span> <span className="ml-1 text-base font-medium">{icon}</span></div>
              <div className="mt-1 text-zinc-500">Hook type: <span className="font-medium text-zinc-800">{a.hook_type}</span></div>
              {s.title && <p className="mt-2 line-clamp-2">{s.title}</p>}
              {s.views != null && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-700">
                  <span>▶ {fmt(s.views)}</span><span>♥ {fmt(s.likes)}</span><span>{fmt(s.comments)} comments</span>
                  <span className="rounded bg-cyan/10 px-2 text-ink">{fmt(s.viewsPerDay)} views/day</span>
                  <span className="rounded bg-cyan/10 px-2 text-ink">{((s.engagementRate ?? 0) * 100).toFixed(1)}% engagement</span>
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {([["Visual hook", a.visual_hook], ["Spoken hook", a.verbal_hook || "No speech"], ["On-screen text", a.on_screen_text || "None"]] as const).map(([k, v]) => (
              <div key={k} className="rounded-md border border-zinc-200 bg-surface p-3 text-sm">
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
              <h2 className="mb-2 font-semibold">Rewritten hooks</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{a.rewrite_hooks.map((w) => <li key={w}>&ldquo;{w}&rdquo;</li>)}</ul>
            </section>
          )}
          <div className="rounded-lg border border-ink/15 bg-cyan/10 p-4 text-sm">
            <p>Use this video’s opening and a rewritten hook to start an editable UGC brief.</p>
            <button type="button" onClick={openBrief} disabled={!ready} className="mt-3 rounded-md btn-grad px-4 py-2 font-medium disabled:opacity-50">
              Turn into a brief
            </button>
          </div>
          <ErrorBox error={briefError} />
          <Unlock locked={data.locked} what="improvement tips & rewritten hooks" signedIn={signedIn} />
        </>
      )}
    </div>
  );
}
