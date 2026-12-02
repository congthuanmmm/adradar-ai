"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { parseTarget } from "@/lib/parse";
import { trackSeo } from "@/lib/seoEvents";
import { ago } from "@/components/format";

type Snap = { active: number; pages: number; long: string[]; checkedAt: string; top: { id: string; page: string; days: number; variants: number; thumb?: string; body: string }[] };
type Watch = { id: string; kind: string; label: string; value: string; last_checked_at: string | null; last_snapshot: Snap | null };
type Alert = { id: string; watch_id: string; kind: string; title: string; created_at: string; read_at: string | null };

export default function Watchlist() {
  const { session, ready } = useSession();
  const [watches, setWatches] = useState<Watch[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [max, setMax] = useState(3);
  const [target, setTarget] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [fromLookup, setFromLookup] = useState(false);
  const [notice, setNotice] = useState("");
  const load = useCallback(async (t: string) => {
    const r = await authFetch(t, "/api/watchlist");
    if (!r.ok) throw new Error("Could not load your Watchlist. Refresh to try again.");
    const j = await r.json();
    setWatches(j.watches ?? []);
    setAlerts(j.alerts ?? []);
    setMax(j.max ?? 3);
    setLoaded(true);
    return j;
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const proposed = params.get("target")?.trim().slice(0, 120) ?? "";
    if (params.get("from") === "brand-ads-lookup" && parseTarget(proposed)) {
      setTarget(proposed);
      setFromLookup(true);
    }
  }, []);
  useEffect(() => {
    if (ready && !session) location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
    if (session) {
      const token = session.access_token;
      load(token)
        .then((j) => j.unread && authFetch(token, "/api/watchlist", { method: "PATCH" }).catch(() => {}))
        .catch(() => setErr("Could not load your Watchlist. Refresh to try again."));
    }
  }, [session, ready, load]);
  useEffect(() => {
    if (!session || !watches.some((w) => !w.last_checked_at)) return;
    const t = setInterval(() => void load(session.access_token).catch(() => {}), 8000);
    return () => clearInterval(t);
  }, [session, watches, load]);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!session || busy || !loaded || watches.length >= max) return;
    setBusy(true);
    setErr("");
    setNotice("");
    try {
      const r = await authFetch(session.access_token, "/api/watchlist", { method: "POST", body: JSON.stringify({ target }) });
      const j = await r.json();
      if (!r.ok) {
        setErr(j.error ?? "Could not track this brand. Try again.");
        return;
      }
      if (fromLookup) {
        trackSeo("watchlist", "completed", "brand-ads-lookup", watches.length === 0);
        setFromLookup(false);
        window.history.replaceState(null, "", location.pathname);
      }
      setTarget("");
      setNotice("Brand added to your Watchlist.");
      setWatches((current) => current.some((watch) => watch.id === j.watch.id)
        ? current
        : [...current, { ...j.watch, last_checked_at: null }]);
      await load(session.access_token).catch(() => {});
    } catch {
      setErr("Could not track this brand. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    if (!session || !confirm("Stop tracking this brand?")) return;
    await authFetch(session.access_token, `/api/watchlist?id=${id}`, { method: "DELETE" });
    load(session.access_token);
  }
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Competitor watchlist</h1>
        <p className="mt-1 text-sm text-zinc-500">Track up to {max} brands. We check their Meta ads every week and alert you here when they launch a burst of new creatives or an ad passes 30 days running. Free, no credits used.</p>
        {fromLookup && <p className="mt-4 text-sm text-zinc-600">Confirm the target from Brand Ads Lookup to start tracking it.</p>}
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="watch-target" className="sr-only">Domain, Facebook Page or keyword</label>
          <input id="watch-target" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Domain (brand.com), Facebook Page ID/link, or keyword" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
          <button disabled={!loaded || busy || target.trim().length < 2 || watches.length >= max} className="rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">{busy ? "Adding…" : `Track (${watches.length}/${max})`}</button>
        </form>
        {loaded && watches.length >= max && <p className="mt-2 text-sm text-zinc-600">Your Watchlist is full. Remove a brand before tracking another.</p>}
        {notice && <p role="status" className="mt-2 text-sm text-zinc-600">{notice}</p>}
        {err && <p role="alert" className="mt-2 text-sm text-red-400">{err}</p>}

        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            {watches.map((w) => {
              const s = w.last_snapshot;
              return (
                <section key={w.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{w.label}</h2>
                    <span className="rounded bg-zinc-100 px-1.5 text-xs">{w.kind}</span>
                    <span className="text-xs text-zinc-500">{w.last_checked_at ? `checked ${ago(w.last_checked_at)}` : "first check running…"}</span>
                    <button onClick={() => remove(w.id)} className="ml-auto text-xs text-zinc-400">Remove</button>
                  </div>
                  {s && (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <span className="rounded bg-cyan/10 px-2 py-0.5">{s.active} active ads</span>
                        <span className="rounded bg-zinc-100 px-2 py-0.5">{s.pages} Pages</span>
                        <span className="rounded bg-zinc-100 px-2 py-0.5">{s.long.length} running 30+ days</span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {s.top.slice(0, 4).map((a) => (
                          <a key={a.id} href={`https://www.facebook.com/ads/library/?id=${a.id}`} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-white/10 text-xs">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {a.thumb ? <img src={a.thumb} alt="" className="aspect-square w-full object-cover" referrerPolicy="no-referrer" /> : <div className="aspect-square bg-zinc-100" />}
                            <p className="p-1.5">{a.days}d · {a.variants} var.</p>
                          </a>
                        ))}
                      </div>
                      {s.active === 0 && <p className="mt-2 text-xs text-zinc-500">No active Meta ads found for this target right now.</p>}
                    </>
                  )}
                </section>
              );
            })}
            {loaded && watches.length === 0 && <p className="text-sm text-zinc-500">Nothing tracked yet. Add a competitor&apos;s store domain to start.</p>}
          </div>
          <aside>
            <h2 className="font-semibold">Alerts</h2>
            <ul className="mt-2 space-y-2">
              {alerts.map((a) => (
                <li key={a.id} className={`rounded-lg border p-2.5 text-sm ${a.read_at ? "border-white/10" : "border-cyan/40 bg-cyan/5"}`}>
                  <p>{a.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-500">{ago(a.created_at)}</p>
                </li>
              ))}
              {alerts.length === 0 && <li className="text-sm text-zinc-500">No alerts yet.</li>}
            </ul>
          </aside>
        </div>
      </main>
    </>
  );
}
