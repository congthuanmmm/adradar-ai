"use client";

import { useMemo, useState } from "react";
import Header, { useMe } from "@/components/Header";
import ItemCard from "@/components/ItemCard";
import SaveDialog from "@/components/SaveDialog";
import SearchProgress, { type Step, type StepState } from "@/components/SearchProgress";
import { authFetch } from "@/lib/hooks/useSession";
import { pagesRunningMap } from "@/lib/scaling";
import { COUNTRIES } from "@/lib/site";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";

type Tab = "ads" | "viral";
type Status = Record<Platform, "idle" | "loading" | "done" | "error">;

export default function SearchPage() {
  const [refresh, setRefresh] = useState(0);
  const { session, ready } = useMe(refresh);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("US");
  const [tab, setTab] = useState<Tab>("viral");
  const [items, setItems] = useState<Record<Platform, Item[]>>({ meta: [], tiktok: [], youtube: [] });
  const [status, setStatus] = useState<Status>({ meta: "idle", tiktok: "idle", youtube: "idle" });
  const [errors, setErrors] = useState<Partial<Record<Platform, string>>>({});
  const [keywords, setKeywords] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<{ started: number; ended: number | null; kw: StepState; ai: StepState; cached: Platform[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [hideLow, setHideLow] = useState(true);
  const [hideSponsored, setHideSponsored] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<"all" | "tiktok" | "youtube">("all");

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return (location.href = "/login?next=/app");
    setErr(""); setErrors({}); setKeywords([]); setRunning(true);
    setItems({ meta: [], tiktok: [], youtube: [] });
    setStatus({ meta: "loading", tiktok: "loading", youtube: "loading" });
    setRun({ started: Date.now(), ended: null, kw: "loading", ai: "idle", cached: [] });
    const r = await authFetch(session.access_token, "/api/search", { method: "POST", body: JSON.stringify({ query, country }) });
    if (!r.ok || !r.body) {
      setErr((await r.json().catch(() => ({}))).error ?? "Search failed");
      setRun(null);
      setStatus({ meta: "idle", tiktok: "idle", youtube: "idle" });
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
    const all = [...items.tiktok, ...items.youtube]
      .filter((i) => platformFilter === "all" || i.platform === platformFilter)
      .filter((i) => !hideLow || i.relevance == null || i.relevance >= 40)
      .filter((i) => !hideSponsored || !(i.data as VideoData).sponsored);
    return all.sort((a, b) => (b.data as VideoData).views - (a.data as VideoData).views);
  }, [items, hideLow, hideSponsored, platformFilter]);
  const ads = useMemo(
    () => items.meta.filter((i) => !hideLow || i.relevance == null || i.relevance >= 40).sort((a, b) => (b.data as AdData).daysRunning - (a.data as AdData).daysRunning),
    [items, hideLow],
  );
  const list = tab === "ads" ? ads : viral;
  const pages = useMemo(() => pagesRunningMap(items.meta.map((i) => i.data as AdData)), [items.meta]);
  const steps: Step[] = run
    ? [
        { key: "kw", label: "Related keywords", state: run.kw },
        ...(["meta", "tiktok", "youtube"] as Platform[]).map((p) => ({
          key: p,
          label: { meta: "Meta Ad Library", tiktok: "TikTok", youtube: "YouTube Shorts" }[p],
          state: status[p] as StepState,
          count: items[p].length,
          note: errors[p] ?? (run.cached.includes(p) ? "cached" : undefined),
        })),
        { key: "ai", label: "AI relevance check", state: run.ai },
      ]
    : [];
  const loadingTab = tab === "ads" ? status.meta === "loading" : status.tiktok === "loading" || status.youtube === "loading";

  return (
    <>
      <Header refreshKey={refresh} />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <form onSubmit={search} className="flex flex-wrap gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Product or niche, e.g. portable car vacuum" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-md border border-zinc-300 px-2">
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
          <button disabled={running || query.trim().length < 2 || !ready} className="rounded-md bg-indigo-600 px-5 py-2 font-medium text-white disabled:opacity-50">
            {running ? "Searching…" : "Search"}
          </button>
        </form>
        {err && <p className="mt-3 text-sm text-red-600">{err}{err.includes("credits") && <> · <a href="/pricing" className="underline">Upgrade</a></>}</p>}
        {run && <SearchProgress steps={steps} started={run.started} ended={run.ended} summary={`${items.tiktok.length + items.youtube.length} videos, ${items.meta.length} ads`} />}
        {keywords.length > 0 && <p className="mt-2 text-xs text-zinc-500">Related keywords: {keywords.join(", ")}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 text-sm">
          {(["viral", "ads"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-3 py-2 ${tab === t ? "border-indigo-600 font-medium" : "border-transparent text-zinc-500"}`}>
              {t === "viral" ? `Viral Videos · 14 days (${viral.length})` : `Running Ads (${ads.length})`}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-3 pb-2 text-xs text-zinc-600">
            {tab === "viral" && (
              <>
                <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value as typeof platformFilter)} className="rounded border px-1 py-0.5">
                  <option value="all">All platforms</option><option value="tiktok">TikTok</option><option value="youtube">YouTube Shorts</option>
                </select>
                <label><input type="checkbox" checked={hideSponsored} onChange={(e) => setHideSponsored(e.target.checked)} /> Organic only</label>
              </>
            )}
            <label><input type="checkbox" checked={hideLow} onChange={(e) => setHideLow(e.target.checked)} /> Hide low relevance</label>
          </div>
        </div>
        {Object.entries(errors).length > 0 && (
          <p className="mt-2 text-xs text-amber-700">{Object.entries(errors).map(([p, e]) => `${p}: ${e}`).join(" · ")}</p>
        )}
        {tab === "ads" && list.length > 0 && <p className="mt-2 text-xs text-zinc-500">Days running and variant count are signals of a scaling ad, not proof of profitability. Spend and ROAS are not public.</p>}
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((i) => (
            <ItemCard key={i.id} item={i} pagesRunning={pages.get((i.data as AdData).externalId)} busy={busy === i.id} onTeardown={() => teardown(i)} onSave={() => setSaving(i.id)} />
          ))}
          {loadingTab && Array.from({ length: 5 }).map((_, k) => <div key={k} className="aspect-[9/14] animate-pulse rounded-lg bg-zinc-100" />)}
        </div>
        {!loadingTab && !running && list.length === 0 && status.meta !== "idle" && <p className="mt-8 text-center text-sm text-zinc-500">No results for this tab.</p>}
        {saving && session && <SaveDialog token={session.access_token} itemId={saving} onClose={() => setSaving(null)} />}
      </main>
    </>
  );
}
