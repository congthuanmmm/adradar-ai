"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Header, { useMe } from "@/components/Header";
import ItemCard from "@/components/ItemCard";
import SaveDialog from "@/components/SaveDialog";
import SearchProgress, { type Step, type StepState } from "@/components/SearchProgress";
import { authFetch } from "@/lib/hooks/useSession";
import { pagesRunningMap, viewsPerDay } from "@/lib/scaling";
import { COUNTRIES } from "@/lib/site";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";

type Tab = "ads" | "viral" | "tiktok_ads";
type Status = Record<Platform, "idle" | "loading" | "done" | "error">;

export default function SearchPage() {
  const [refresh, setRefresh] = useState(0);
  const { session, ready, me } = useMe(refresh);
  const tabParam = useSearchParams().get("tab");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("US");
  const [tab, setTab] = useState<Tab>("viral");
  const [items, setItems] = useState<Record<Platform, Item[]>>({ meta: [], tiktok: [], youtube: [], reels: [], facebook: [], tiktok_ads: [] });
  const [status, setStatus] = useState<Status>({ meta: "idle", tiktok: "idle", youtube: "idle", reels: "idle", facebook: "idle", tiktok_ads: "idle" });
  const [errors, setErrors] = useState<Partial<Record<Platform, string>>>({});
  const [keywords, setKeywords] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<{ started: number; ended: number | null; kw: StepState; ai: StepState; cached: Platform[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [hideLow, setHideLow] = useState(true);
  const [hideSponsored, setHideSponsored] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<"all" | "tiktok" | "youtube" | "reels" | "facebook">("all");

  useEffect(() => {
    setTab(tabParam === "ads" || tabParam === "tiktok_ads" ? tabParam : "viral");
  }, [tabParam]);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q");
    if (q) setQuery(q.slice(0, 120));
  }, []);

  async function search(e?: React.FormEvent, override?: string) {
    e?.preventDefault();
    if (!session) return (location.href = "/login?next=/app");
    const q = override ?? query;
    if (override) setQuery(override);
    setErr(""); setErrors({}); setKeywords([]); setRunning(true);
    setItems({ meta: [], tiktok: [], youtube: [], reels: [], facebook: [], tiktok_ads: [] });
    setStatus({ meta: "loading", tiktok: "loading", youtube: "loading", reels: "loading", facebook: "loading", tiktok_ads: "loading" });
    setRun({ started: Date.now(), ended: null, kw: "loading", ai: "idle", cached: [] });
    const r = await authFetch(session.access_token, "/api/search", { method: "POST", body: JSON.stringify({ query: q, country }) });
    if (!r.ok || !r.body) {
      setErr((await r.json().catch(() => ({}))).error ?? "Search failed");
      setRun(null);
      setStatus({ meta: "idle", tiktok: "idle", youtube: "idle", reels: "idle", facebook: "idle", tiktok_ads: "idle" });
      setRunning(false);
      return;
    }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split("\n\n");
      buf = parts.pop() ?? "";
      for (const part of parts) {
        const ev = part.match(/^event: (.*)$/m)?.[1];
        const data = JSON.parse(part.match(/^data: (.*)$/m)?.[1] ?? "{}");
        if (ev === "items") {
          setItems((s) => ({ ...s, [data.platform]: data.items }));
          setStatus((s) => ({ ...s, [data.platform]: "done" }));
          setRun((x) => x && (data.cached ? { ...x, cached: [...x.cached, data.platform] } : { ...x, ai: "loading" }));
        } else if (ev === "scores") {
          setItems((s) => ({ ...s, [data.platform]: s[data.platform as Platform].map((i) => ({ ...i, relevance: data.scores[i.id] ?? i.relevance })) }));
        } else if (ev === "error") {
          setErrors((s) => ({ ...s, [data.platform]: data.error }));
          setStatus((s) => ({ ...s, [data.platform]: "error" }));
        } else if (ev === "keywords") {
          setKeywords(data.keywords);
          setRun((x) => x && { ...x, kw: "done" });
        } else if (ev === "done") setRun((x) => x && { ...x, kw: "done", ai: "done", ended: Date.now() });
      }
    }
    setRunning(false);
    setRun((x) => x && (x.ended ? x : { ...x, ended: Date.now(), ai: x.ai === "done" ? "done" : "error" }));
    setRefresh((n) => n + 1);
  }

  async function teardown(item: Item) {
    if (!session) return;
    setBusy(item.id);
    const r = await authFetch(session.access_token, "/api/teardown", { method: "POST", body: JSON.stringify({ itemId: item.id }) });
    const j = await r.json();
    setBusy(null);
    if (r.ok) location.href = `/app/teardowns/${j.id}`;
    else alert(j.error);
  }

  const viral = useMemo(() => {
    const all = [...items.tiktok, ...items.youtube, ...items.reels, ...items.facebook]
      .filter((i) => platformFilter === "all" || i.platform === platformFilter)
      .filter((i) => !hideLow || i.relevance == null || i.relevance >= 40)
      .filter((i) => !hideSponsored || !(i.data as VideoData).sponsored);
    return all.sort((a, b) => viewsPerDay(b.data as VideoData) - viewsPerDay(a.data as VideoData));
  }, [items, hideLow, hideSponsored, platformFilter]);
  const ads = useMemo(
    () => items.meta.filter((i) => !hideLow || i.relevance == null || i.relevance >= 40).sort((a, b) => (b.data as AdData).daysRunning - (a.data as AdData).daysRunning),
    [items, hideLow],
  );
  const ttAds = useMemo(
    () => items.tiktok_ads.filter((i) => !hideLow || i.relevance == null || i.relevance >= 40).sort((a, b) => ((b.data as VideoData).likes ?? 0) - ((a.data as VideoData).likes ?? 0)),
    [items.tiktok_ads, hideLow],
  );
  const ttOffTopic = items.tiktok_ads.length > 0 && items.tiktok_ads.every((i) => i.relevance != null && i.relevance < 40);
  const list = tab === "ads" ? ads : tab === "tiktok_ads" ? ttAds : viral;
  const pages = useMemo(() => pagesRunningMap(items.meta.map((i) => i.data as AdData)), [items.meta]);
  const steps: Step[] = run
    ? [
        { key: "kw", label: "Related keywords", state: run.kw },
        ...(["meta", "tiktok_ads", "tiktok", "youtube", "reels", "facebook"] as Platform[]).map((p) => ({
          key: p,
          label: { meta: "Meta Ad Library", tiktok_ads: "TikTok Creative Center", tiktok: "TikTok", youtube: "YouTube Shorts", reels: "Instagram Reels", facebook: "Facebook Reels" }[p],
          state: status[p] as StepState,
          count: items[p].length,
          note: errors[p] ?? (run.cached.includes(p) ? "cached" : undefined),
        })),
        { key: "ai", label: "AI relevance check", state: run.ai },
      ]
    : [];
  const loadingTab = tab === "ads" ? status.meta === "loading" : tab === "tiktok_ads" ? status.tiktok_ads === "loading" : status.tiktok === "loading" || status.youtube === "loading" || status.reels === "loading";

  return (
    <>
      <Header refreshKey={refresh} />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
        <section aria-labelledby="tool-title" className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet/[0.14] via-surface to-cyan/[0.08] ${run ? "p-4 md:p-5" : "px-5 py-10 text-center md:px-10 md:py-14"}`}>
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan/20 blur-3xl" />
          {!run && (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Ad search</p>
              <h1 id="tool-title" className="mx-auto mt-3 max-w-2xl font-display text-[clamp(1.8rem,3.6vw,2.8rem)] font-bold leading-tight">
                Find winning ads and <span className="text-grad">viral videos</span> for any product
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-600 md:text-base">One search scans Meta Ad Library, TikTok Creative Center and 7-day viral TikTok, Shorts and Reels.</p>
            </>
          )}
          {run && <h1 id="tool-title" className="sr-only">Ad search</h1>}
          <form onSubmit={search} className={`relative mx-auto flex flex-col gap-2 rounded-2xl border border-white/10 bg-black/30 p-2 sm:flex-row ${run ? "" : "mt-8 max-w-3xl"}`}>
            <label htmlFor="q" className="sr-only">Product or niche</label>
            <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Product or niche, e.g. portable car vacuum" className="min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3 text-base outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-cyan/60" />
            <label htmlFor="country" className="sr-only">Country</label>
            <select id="country" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm">
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
            <button disabled={running || query.trim().length < 2 || !ready} className="btn-grad rounded-xl px-6 py-3 font-semibold disabled:opacity-50">
              {running ? "Searching…" : "Search"}
            </button>
          </form>
          {!run && (
            <div className="relative mt-4 flex flex-wrap justify-center gap-2 text-sm">
              <span className="py-1 text-zinc-500">Try:</span>
              {["glow pajama", "spin scrubber", "portable car vacuum", "posture corrector"].map((s) => (
                <button key={s} type="button" disabled={running || !ready} onClick={() => search(undefined, s)} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 transition-colors hover:border-cyan/60 hover:text-ink disabled:opacity-50">
                  {s}
                </button>
              ))}
            </div>
          )}
        </section>
        {!run && (
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Searches left", me ? String(me.search_credits) : "–"],
              ["Teardowns left", me ? String(me.teardown_credits) : "–"],
              ["Sources per search", "6"],
              ["Viral window", "7 days"],
            ].map(([k, v]) => (
              <div key={k} className="lift rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="text-xs text-zinc-500">{k}</dt>
                <dd className="mt-1 font-display text-2xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {err && <p className="mt-3 text-sm text-red-400">{err}{err.includes("credits") && <> · <a href="/pricing" className="underline">Upgrade</a></>}</p>}
        {run && <SearchProgress steps={steps} started={run.started} ended={run.ended} summary={`${viral.length} videos, ${items.meta.length + items.tiktok_ads.length} ads`} />}
        {keywords.length > 0 && <p className="mt-2 text-xs text-zinc-500">Related keywords: {keywords.join(", ")}</p>}
        {!run && !err && (
          <section aria-labelledby="start" className="mt-6 rounded-2xl border border-zinc-200 bg-surface p-5">
            <h2 id="start" className="font-display text-lg font-semibold">How it works</h2>
            <ol className="mt-3 grid gap-3 text-sm text-zinc-600 sm:grid-cols-3">
              <li><span className="font-medium text-ink">1. Search a product.</span> One search scans Meta ads, TikTok Creative Center, and 7-day viral TikTok, Shorts and Reels. Uses 1 search credit.</li>
              <li><span className="font-medium text-ink">2. Tear down a winner.</span> Click AI teardown on any video for hook, transcript, storyboard and angles. Uses 1 teardown credit.</li>
              <li><span className="font-medium text-ink">3. Save and brief.</span> Save to a swipe board, generate a creative brief, or compare 3+ teardowns for shared patterns.</li>
            </ol>
          </section>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 text-sm">
          {(["viral", "ads", "tiktok_ads"] as Tab[]).map((t) => (
            <button key={t} onClick={() => (setTab(t), history.replaceState(null, "", `/app?tab=${t}`))} className={`-mb-px border-b-2 px-3 py-2 ${tab === t ? "border-ink font-medium" : "border-transparent text-zinc-500"}`}>
              {t === "viral" ? `Viral Videos · 7 days (${viral.length})` : t === "ads" ? `Meta Ads (${ads.length})` : `TikTok Ads (${ttAds.length})`}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-3 pb-2 text-xs text-zinc-600">
            {tab === "viral" && (
              <>
                <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value as typeof platformFilter)} className="rounded border px-1 py-0.5">
                  <option value="all">All platforms</option><option value="tiktok">TikTok</option><option value="youtube">YouTube Shorts</option><option value="reels">Instagram Reels</option><option value="facebook">Facebook Reels</option>
                </select>
                <label><input type="checkbox" checked={hideSponsored} onChange={(e) => setHideSponsored(e.target.checked)} /> Organic only</label>
              </>
            )}
            <label><input type="checkbox" checked={hideLow} onChange={(e) => setHideLow(e.target.checked)} /> Hide low relevance</label>
          </div>
        </div>
        {Object.entries(errors).length > 0 && (
          <p className="mt-2 text-xs text-amber-400">{Object.entries(errors).map(([p, e]) => `${p}: ${e}`).join(" · ")}</p>
        )}
        {tab === "tiktok_ads" && ttOffTopic && (
          <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            TikTok Creative Center has no top ads matching this keyword. {hideLow ? "Untick “Hide low relevance” to browse this month’s overall top ads instead." : "Showing this month’s overall top ads instead."}
          </p>
        )}
        {tab === "tiktok_ads" && list.length > 0 && <p className="mt-2 text-xs text-zinc-500">Top ads from TikTok Creative Center, last 30 days. CTR and budget are TikTok&apos;s own relative labels.</p>}
        {tab === "ads" && list.length > 0 && <p className="mt-2 text-xs text-zinc-500">Days running and variant count are signals of a scaling ad, not proof of profitability. Spend and ROAS are not public.</p>}
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((i) => (
            <ItemCard key={i.id} item={i} pagesRunning={pages.get((i.data as AdData).externalId)} busy={busy === i.id} onTeardown={() => teardown(i)} onSave={() => setSaving(i.id)} />
          ))}
          {loadingTab && Array.from({ length: 5 }).map((_, k) => <div key={k} className="aspect-[9/14] animate-pulse rounded-lg bg-zinc-100" />)}
        </div>
        {!loadingTab && !running && list.length === 0 && status.meta !== "idle" && !(tab === "tiktok_ads" && ttOffTopic) && <p className="mt-8 text-center text-sm text-zinc-500">No results for this tab.</p>}
        {saving && session && <SaveDialog token={session.access_token} itemId={saving} onClose={() => setSaving(null)} />}
      </main>
    </>
  );
}
