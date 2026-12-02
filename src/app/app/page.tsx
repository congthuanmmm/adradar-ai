"use client";
import Link from "next/link";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Header, { useMe } from "@/components/Header";
import ItemCard from "@/components/ItemCard";
import SaveDialog from "@/components/SaveDialog";
import WorkingNote from "@/components/WorkingNote";
import AudienceBar from "@/components/AudienceBar";
import ProductsTab from "@/components/ProductsTab";
import { isPaidPlan } from "@/lib/plan";
import SearchProgress, { type Step, type StepState } from "@/components/SearchProgress";
import { authFetch } from "@/lib/hooks/useSession";
import { pagesRunningMap, viewsPerDay } from "@/lib/scaling";
import { COUNTRIES, REELS_FALLBACK_DAYS, VIRAL_WINDOW_DAYS } from "@/lib/site";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";
import { DEMO_QUERIES } from "@/lib/demoQueries";
import { trackSeo } from "@/lib/seoEvents";

type ListTab = "ads" | "viral" | "tiktok_ads";
type Tab = ListTab | "products";
type Status = Record<Platform, "idle" | "loading" | "done" | "error">;

export default function SearchPage() {
  const [refresh, setRefresh] = useState(0);
  const { session, ready, me } = useMe(refresh);
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const fromBeautyTrends = params.get("source") === "beauty-trends";
  const [query, setQuery] = useState(() => params.get("q")?.slice(0, 120) ?? "");
  const [country, setCountry] = useState<string>(() => COUNTRIES.find((c) => c.code === params.get("country")?.toUpperCase())?.code ?? "US");
  const [tab, setTab] = useState<Tab>("viral");
  const [items, setItems] = useState<Record<Platform, Item[]>>({ meta: [], tiktok: [], youtube: [], reels: [], facebook: [], tiktok_ads: [] });
  const [status, setStatus] = useState<Status>({ meta: "idle", tiktok: "idle", youtube: "idle", reels: "idle", facebook: "idle", tiktok_ads: "idle" });
  const [errors, setErrors] = useState<Partial<Record<Platform, string>>>({});
  const [keywords, setKeywords] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [running, setRunning] = useState(false);
  const inFlight = useRef(false);
  const trendsSearchRecorded = useRef(false);
  const [lastReq, setLastReq] = useState<{ q: string; c: string } | null>(null);
  const [run, setRun] = useState<{ started: number; ended: number | null; kw: StepState; ai: StepState; cached: Platform[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [searchId, setSearchId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [hideLow, setHideLow] = useState(true);
  const [hideSponsored, setHideSponsored] = useState(false);
  const [demo, setDemo] = useState<{ query: string; country: string; savedAt: string | null; queries: string[] } | null>(null);
  const [platformFilter, setPlatformFilter] = useState<"all" | "tiktok" | "youtube" | "reels" | "facebook">("all");

  useEffect(() => {
    setTab(tabParam === "ads" || tabParam === "tiktok_ads" || tabParam === "products" ? tabParam : "viral");
  }, [tabParam]);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q");
    if (q) setQuery(q.slice(0, 120));
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q");
    if (ready && !session && q && !fromBeautyTrends) void search(undefined, q.slice(0, 80));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session, fromBeautyTrends]);

  async function demoSearch(q: string, c: string) {
    const r = await fetch(`/api/search/demo?q=${encodeURIComponent(q)}&country=${encodeURIComponent(c)}`);
    if (!r.ok) throw new Error("Demo search failed. Please try again.");
    const j = await r.json();
    setErrors({}); setKeywords([]);
    setDemo({ query: q, country: c, savedAt: j.savedAt ?? null, queries: j.queries ?? [] });
    const empty = { meta: [], tiktok: [], youtube: [], reels: [], facebook: [], tiktok_ads: [] };
    if (!j.items) {
      setItems(empty); setRun(null);
      setStatus({ meta: "idle", tiktok: "idle", youtube: "idle", reels: "idle", facebook: "idle", tiktok_ads: "idle" });
      return;
    }
    setItems({ ...empty, ...j.items });
    setStatus({ meta: "done", tiktok: "done", youtube: "done", reels: "done", facebook: "done", tiktok_ads: "done" });
    const now = Date.now();
    setRun({ started: now, ended: now, kw: "done", ai: "done", cached: Object.keys(j.items) as Platform[] });
  }

  async function search(e?: React.FormEvent, override?: string, c = country) {
    e?.preventDefault();
    const q = (override ?? query).trim();
    if (inFlight.current || q.length < 2) return;
    if (fromBeautyTrends && !session) {
      if (ready) {
        const next = `/app?${new URLSearchParams({ q, country: c, source: "beauty-trends" })}`;
        location.href = `/login?mode=signup&next=${encodeURIComponent(next)}`;
      }
      return;
    }
    if (override) setQuery(override);
    if (c !== country) setCountry(c);
    inFlight.current = true;
    setRunning(true);
    setErr("");
    try {
      if (session) await liveSearch(session.access_token, q, c);
      else await demoSearch(q, c);
    } catch {
      setErr("Could not connect to search. Please try again.");
    } finally {
      inFlight.current = false;
      setRunning(false);
      if (session) setRefresh((n) => n + 1);
    }
  }

  async function liveSearch(token: string, q: string, c: string) {
    const started = Date.now();
    const r = await authFetch(token, "/api/search", { method: "POST", body: JSON.stringify({ query: q, country: c }) });
    if (!r.ok || !r.body) {
      setErr((await r.json().catch(() => ({}))).error ?? "Search failed");
      return;
    }
    setErrors({}); setKeywords([]);
    setItems({ meta: [], tiktok: [], youtube: [], reels: [], facebook: [], tiktok_ads: [] });
    setStatus({ meta: "loading", tiktok: "loading", youtube: "loading", reels: "loading", facebook: "loading", tiktok_ads: "loading" });
    setRun({ started, ended: null, kw: "loading", ai: "idle", cached: [] });
    setLastReq({ q, c });
    setSearchId(null);
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    const answered = new Set<string>();
    let viralSourceAnswered = false;
    for (;;) {
      const { value, done } = await reader.read().catch(() => ({ value: undefined, done: true as const }));
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split("\n\n");
      buf = parts.pop() ?? "";
      for (const part of parts) {
        const ev = part.match(/^event: (.*)$/m)?.[1];
        let data;
        try {
          data = JSON.parse(part.match(/^data: ([^\n]*)/m)?.[1] ?? "{}");
        } catch {
          continue;
        }
        if (ev === "items" || ev === "error") answered.add(data.platform);
        if (ev === "items") {
          if (["tiktok", "youtube", "reels", "facebook"].includes(data.platform) && (!data.paidOnly || data.items.length > 0)) {
            viralSourceAnswered = true;
          }
          setItems((s) => ({ ...s, [data.platform]: data.items }));
          setStatus((s) => ({ ...s, [data.platform]: "done" }));
          setRun((x) => x && (data.cached ? { ...x, cached: [...x.cached, data.platform] } : { ...x, ai: "loading" }));
          if (data.paidOnly) setErrors((s) => ({ ...s, [data.platform]: data.items.length ? "saved results, live search on paid plans" : "live search on paid plans" }));
          if (data.stale) setErrors((s) => ({ ...s, [data.platform]: `${data.notice ?? "live source busy"}, showing results saved ${new Date(data.stale).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` }));
        } else if (ev === "scores") {
          setItems((s) => ({ ...s, [data.platform]: s[data.platform as Platform].map((i) => ({ ...i, relevance: data.scores[i.id] ?? i.relevance })) }));
        } else if (ev === "error") {
          setErrors((s) => ({ ...s, [data.platform]: data.error }));
          setStatus((s) => ({ ...s, [data.platform]: "error" }));
        } else if (ev === "keywords") {
          setKeywords(data.keywords);
          setRun((x) => x && { ...x, kw: "done" });
        } else if (ev === "done") {
          setRun((x) => x && { ...x, kw: "done", ai: "done", ended: Date.now() });
          setSearchId(data.searchId ?? null);
          if (fromBeautyTrends && viralSourceAnswered && !trendsSearchRecorded.current) {
            trendsSearchRecorded.current = true;
            trackSeo("trends", "completed", "beauty-trends");
          }
        }
      }
    }
    // A stream that ends early leaves no source spinning forever.
    const missing = (Object.keys(items) as Platform[]).filter((p) => !answered.has(p));
    if (missing.length) {
      setStatus((s) => ({ ...s, ...Object.fromEntries(missing.map((p) => [p, "error"])) }));
      setErrors((e) => ({ ...e, ...Object.fromEntries(missing.map((p) => [p, "The search stopped before this source answered. Try again."])) }));
    }
    setRun((x) => x && (x.ended ? x : { ...x, ended: Date.now(), ai: x.ai === "done" ? "done" : "error" }));
  }

  async function teardown(item: Item) {
    if (!session) return (location.href = "/login?next=/app");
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
    () =>
      items.tiktok_ads
        .filter((i) => !hideLow || i.relevance == null || i.relevance >= 40 || (i.data as VideoData).industry)
        .sort((a, b) => Number(!!(a.data as VideoData).industry) - Number(!!(b.data as VideoData).industry) || ((b.data as VideoData).likes ?? 0) - ((a.data as VideoData).likes ?? 0)),
    [items.tiktok_ads, hideLow],
  );
  const ttOffTopic = items.tiktok_ads.length > 0 && items.tiktok_ads.every((i) => i.relevance != null && i.relevance < 40 && !(i.data as VideoData).industry);
  const ttIndustry = items.tiktok_ads.map((i) => (i.data as VideoData).industry).find(Boolean);
  const list = tab === "ads" ? ads : tab === "tiktok_ads" ? ttAds : tab === "viral" ? viral : [];
  const olderReels = items.reels.some((i) => Date.now() - new Date((i.data as VideoData).publishedAt).getTime() > VIRAL_WINDOW_DAYS * 86_400_000);
  const found = { ads: items.meta.length, tiktok_ads: items.tiktok_ads.length, viral: items.tiktok.length + items.youtube.length + items.reels.length + items.facebook.length };
  const shown = { ads: ads.length, tiktok_ads: ttAds.length, viral: viral.length };
  const hidden = tab === "products" ? 0 : found[tab] - shown[tab];
  const tabCount = (t: ListTab) => (found[t] > shown[t] ? `${shown[t]} of ${found[t]}` : `${shown[t]}`);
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
  const loadingTab = tab === "products" ? false : tab === "ads" ? status.meta === "loading" : tab === "tiktok_ads" ? status.tiktok_ads === "loading" : status.tiktok === "loading" || status.youtube === "loading" || status.reels === "loading" || status.facebook === "loading";

  return (
    <>
      <Header refreshKey={refresh} />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
        <section aria-labelledby="tool-title" className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet/[0.14] via-surface to-cyan/[0.08] ${run ? "p-4 md:p-5" : "px-5 py-10 text-center md:px-10 md:py-14"}`}>
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan/20 blur-3xl" />
          {!run && (
            <>
              <p className="eyebrow text-cyan">Ad search</p>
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
            <button disabled={running || query.trim().length < 2} className="btn-grad rounded-xl px-6 py-3 font-semibold disabled:opacity-50">
              {running ? "Searching…" : "Search"}
            </button>
          </form>
          {!run && (
            <div className="relative mt-4 flex flex-wrap justify-center gap-2 text-sm">
              <span className="py-1 text-zinc-500">Try:</span>
              {DEMO_QUERIES.slice(0, 4).map((s) => (
                <button key={s} type="button" disabled={running} onClick={() => search(undefined, s)} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 transition-colors hover:border-cyan/60 hover:text-ink disabled:opacity-50">
                  {s}
                </button>
              ))}
            </div>
          )}
        </section>
        {!run && (
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Searches left", me ? String(me.search_credits) : session || !ready ? "…" : "Demo"],
              ["Teardowns left", me ? String(me.teardown_credits) : session || !ready ? "…" : "Sign up"],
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
        {demo && !session && (
          <div className="mt-4 rounded-2xl border border-cyan/30 bg-cyan/5 p-4 text-sm">
            {demo.savedAt
              ? <p><b className="text-ink">Demo results</b> from a saved search on {new Date(demo.savedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. Live searches, AI teardowns and briefs need a free account.</p>
              : <p><b className="text-ink">No saved results for “{demo.query}” yet.</b> Live searches need a free account (3 searches and 2 teardowns included).</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href="/login?next=/app" className="btn-grad rounded-full px-4 py-1.5 font-medium">Create free account</a>
              {demo.queries.filter((x) => x !== demo.query.toLowerCase()).slice(0, 5).map((x) => (
                <button key={x} type="button" disabled={running} onClick={() => search(undefined, x, demo.country)} className="rounded-full border border-white/10 px-3 py-1 hover:border-cyan/60 disabled:opacity-50">{x}</button>
              ))}
              {!demo.savedAt && demo.country !== "US" && (
                <button type="button" disabled={running} onClick={() => search(undefined, DEMO_QUERIES[0], "US")} className="rounded-full border border-white/10 px-3 py-1 hover:border-cyan/60 disabled:opacity-50">Try the US demo</button>
              )}
            </div>
          </div>
        )}
        {run && session && <SearchProgress steps={steps} started={run.started} ended={run.ended} summary={`${ads.length + ttAds.length} relevant ads of ${found.ads + found.tiktok_ads} found, ${viral.length} relevant videos of ${found.viral}`} />}
        {run?.ended && session && !running && (me?.search_credits ?? 0) > 0 && Object.values(status).some((x) => x === "error") && (
          <button type="button" onClick={() => lastReq && search(undefined, lastReq.q, lastReq.c)} className="mt-2 rounded-full border border-white/10 px-3 py-1 text-xs hover:border-cyan/60">
            Retry failed sources (sources that answered come from cache; 1 credit, refunded if all fail again)
          </button>
        )}
        {keywords.length > 0 && <p className="mt-2 text-xs text-zinc-500">Related keywords: {keywords.join(", ")}</p>}
        {searchId && <p className="mt-2 text-xs text-zinc-500">Saved to your <Link href={`/app/library/${searchId}`} className="underline hover:text-ink">research library</Link>. Reopening it later uses no credits.</p>}
        {session && run?.ended && !running && tab === "viral" && <AudienceBar token={session.access_token} items={items} paid={isPaidPlan(me?.plan) || !!me?.admin} searchId={searchId} query={lastReq?.q} />}
        {!run && !err && (
          <section aria-labelledby="start" className="mt-6 rounded-2xl border border-zinc-200 bg-surface p-5">
            <h2 id="start" className="font-display text-lg font-semibold">How it works</h2>
            <ol className="mt-3 grid gap-3 text-sm text-zinc-600 sm:grid-cols-3">
              <li><span className="font-medium text-ink">1. Search a product.</span> One search scans Meta ads, TikTok Creative Center, and 7-day viral TikTok, Shorts and Reels. Uses 1 search credit.</li>
              <li><span className="font-medium text-ink">2. Tear down a winner.</span> Click AI teardown on any video for hook, transcript, storyboard and angles. Uses 1 teardown credit.</li>
              <li><span className="font-medium text-ink">3. Save and brief.</span> Save to a swipe board, generate a creative brief, or compare 3+ teardowns for shared patterns.</li>
            </ol>
            {session && <p className="mt-3 text-xs text-zinc-500">New accounts start with a sample <Link href="/app/boards" className="underline hover:text-ink">starter board</Link> and a finished <Link href="/app/teardowns" className="underline hover:text-ink">teardown</Link>, built from saved data and free of credits.</p>}
          </section>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 text-sm">
          {(["viral", "ads", "tiktok_ads", "products"] as Tab[]).map((t) => (
            <button key={t} onClick={() => (setTab(t), history.replaceState(null, "", `/app?tab=${t}`))} className={`-mb-px border-b-2 px-3 py-2 ${tab === t ? "border-ink font-medium" : "border-transparent text-zinc-500"}`}>
              {t === "viral" ? `Viral Videos · 7 days (${tabCount(t)})` : t === "ads" ? `Meta Ads (${tabCount(t)})` : t === "tiktok_ads" ? `TikTok Ads (${tabCount(t)})` : "Shopify Products"}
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
            {tab !== "products" && <label><input type="checkbox" checked={hideLow} onChange={(e) => setHideLow(e.target.checked)} /> Hide low relevance</label>}
          </div>
        </div>
        {Object.entries(errors).length > 0 && tab !== "products" && (
          <p className="mt-2 text-xs text-amber-400">{Object.entries(errors).map(([p, e]) => `${p}: ${e}`).join(" · ")}</p>
        )}
        {hidden > 0 && !running && !(tab === "tiktok_ads" && ttOffTopic) && (
          <p className="mt-2 text-xs text-zinc-600">
            {hidden} {tab === "viral" ? "videos" : "ads"} hidden{hideLow ? " (filters, or AI scored them as a different product or not in English)" : " by filters"}.{" "}
            <button onClick={() => { setHideLow(false); if (tab === "viral") { setPlatformFilter("all"); setHideSponsored(false); } }} className="text-cyan underline">Show all {tab !== "products" && found[tab]}</button>
          </p>
        )}
        {tab === "tiktok_ads" && ttOffTopic && (
          <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            TikTok Creative Center lists only its top-performing ads, and none of them closely match this product. Try a broader keyword, or untick “Hide low relevance” to see the nearest matches.
          </p>
        )}
        {tab === "tiktok_ads" && list.length > 0 && (
          <p className="mt-2 text-xs text-zinc-500">
            {ttIndustry
              ? `Keyword matches first, then the top ${ttIndustry} ads on TikTok Creative Center from the last 180 days.`
              : "Top ads from TikTok Creative Center matching your keyword, last 30 days."}{" "}
            CTR and budget are TikTok&apos;s own relative labels.
          </p>
        )}
        {tab === "viral" && olderReels && <p className="mt-2 text-xs text-zinc-500">Instagram search returned few Reels from the last {VIRAL_WINDOW_DAYS} days, so Reels here go back up to {REELS_FALLBACK_DAYS} days. Check the date on each card.</p>}
        {tab === "ads" && list.length > 0 && <p className="mt-2 text-xs text-zinc-500">Days running and variant count are signals of a scaling ad, not proof of profitability. Spend and ROAS are not public.</p>}
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((i) => (
            <ItemCard key={i.id} item={i} pagesRunning={pages.get((i.data as AdData).externalId)} busy={busy === i.id} onTeardown={() => teardown(i)} onSave={() => (session ? setSaving(i.id) : (location.href = "/login?next=/app"))} />
          ))}
          {loadingTab && Array.from({ length: 5 }).map((_, k) => <div key={k} className="aspect-[9/14] animate-pulse rounded-lg bg-zinc-100" />)}
        </div>
        {tab === "products" && <ProductsTab token={session?.access_token} query={lastReq?.q} country={lastReq?.c} runId={run?.started} paid={isPaidPlan(me?.plan) || !!me?.admin} ready={!!run?.ended && !running} />}
        {tab !== "products" && !loadingTab && !running && list.length === 0 && status.meta !== "idle" && !(tab === "tiktok_ads" && ttOffTopic) && (
          <p className="mt-8 text-center text-sm text-zinc-500">
            {tab === "tiktok_ads" && found.tiktok_ads === 0 ? "TikTok Creative Center lists only its top-performing ads, and none match this keyword. Try a broader term, e.g. the product category." : "No results for this tab."}
          </p>
        )}
        {busy && <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md shadow-2xl"><WorkingNote stages={["Downloading the video", "Watching the first 3 seconds", "Transcribing and mapping the storyboard", "Scoring the hook and writing rewrites"]} typical={50} /></div>}
        {saving && session && <SaveDialog token={session.access_token} itemId={saving} onClose={() => setSaving(null)} />}
      </main>
    </>
  );
}
