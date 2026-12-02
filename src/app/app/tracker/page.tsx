"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import Thumbnail from "@/components/Thumbnail";
import { ago } from "@/components/format";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { TrackPoint, TrackSnapshot } from "@/lib/tracking";

type Track = { id: string; url: string; domain: string; title: string; image: string | null; last_checked_at: string | null; last_snapshot: TrackSnapshot | null; history: TrackPoint[] };
type Alert = { id: string; track_id: string; kind: string; title: string; created_at: string; read_at: string | null };

const money = (cents: number, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
};

export default function Tracker() {
  const { session, ready } = useSession();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [max, setMax] = useState<number | null>(null);
  const [emails, setEmails] = useState(true);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (t: string) => {
    const j = await (await authFetch(t, "/api/tracks")).json();
    setTracks(j.tracks ?? []); setAlerts(j.alerts ?? []); setMax(j.max ?? 0); setEmails(j.emails !== false);
    return j;
  }, []);
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/tracker";
    if (!session) return;
    load(session.access_token).then((j) => {
      const ids = (j.alerts ?? []).filter((a: Alert) => !a.read_at).map((a: Alert) => a.id);
      if (ids.length) authFetch(session.access_token, "/api/tracks", { method: "PATCH", body: JSON.stringify({ ids }) });
    });
  }, [session, ready, load]);
  useEffect(() => {
    if (!session || !tracks.some((t) => !t.last_checked_at)) return;
    const t = setInterval(() => load(session.access_token), 8000);
    return () => clearInterval(t);
  }, [session, tracks, load]);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setBusy(true); setErr("");
    const r = await authFetch(session.access_token, "/api/tracks", { method: "POST", body: JSON.stringify({ url }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? "Could not track this product");
    setUrl(""); load(session.access_token);
  }
  async function remove(id: string) {
    if (!session || !confirm("Stop tracking this product?")) return;
    setErr("");
    await authFetch(session.access_token, `/api/tracks?id=${id}`, { method: "DELETE" });
    load(session.access_token);
  }
  const full = max !== null && tracks.length >= max;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Product tracker</h1>
        <p className="mt-1 text-sm text-zinc-500">
          We re-open each tracked Shopify product page every day and alert you here and by email when it sells out, comes back in stock, changes price, or variants sell out. Stores don&apos;t publish sales numbers, so treat stock and price moves as signals, not sales data. No credits used.
        </p>
        {max === 0 ? (
          <p className="mt-4 rounded-2xl border border-cyan/30 bg-cyan/5 p-4 text-sm text-zinc-600">
            <b className="text-ink">Product tracking is on paid plans.</b> Starter tracks 10 products, Pro 30, Agency 100. <Link href="/pricing" className="underline">See plans</Link>
          </p>
        ) : (
          <>
            <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
              <label htmlFor="track-url" className="sr-only">Store product link</label>
              <input id="track-url" value={url} onChange={(e) => { setUrl(e.target.value); setErr(""); }} placeholder="Store product link, like store.com/products/name" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
              <button disabled={busy || url.trim().length < 8 || full} className="rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">{busy ? "Adding…" : `Track (${tracks.length}/${max ?? "…"})`}</button>
            </form>
            <p className="mt-1 text-xs text-zinc-500">Or press Track on a product in the <Link href="/app?tab=products" className="underline">Shopify Products</Link> tab of a search.</p>
            {err && <p role="alert" className="mt-2 text-sm text-red-400">{err}</p>}
            <label className="mt-3 flex items-center gap-2 text-sm text-zinc-600">
              <input type="checkbox" checked={emails} onChange={(e) => { const on = e.target.checked; setEmails(on); if (session) authFetch(session.access_token, "/api/tracks", { method: "PATCH", body: JSON.stringify({ emails: on }) }); }} />
              Email me a daily digest when something changes
            </label>
          </>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-3">
            {tracks.map((t) => {
              const s = t.last_snapshot;
              const inCount = s?.variants.filter((v) => v.inStock).length ?? 0;
              const days = (t.history ?? []).slice(-14);
              return (
                <section key={t.id} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <a href={t.url} target="_blank" rel="noreferrer" className="block h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    <Thumbnail src={t.image ?? undefined} className="h-full w-full" />
                  </a>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="flex items-start gap-2">
                      <a href={t.url} target="_blank" rel="noreferrer" className="line-clamp-2 font-medium hover:underline">{t.title}</a>
                      <button onClick={() => remove(t.id)} className="ml-auto shrink-0 text-xs text-zinc-400">Remove</button>
                    </div>
                    <p className="text-xs text-zinc-500">{t.domain} · {max === 0 ? "paused, daily checks need a paid plan" : t.last_checked_at ? `checked ${ago(t.last_checked_at)}` : "first check running…"}</p>
                    {s && (
                      <div className="mt-2 flex flex-wrap gap-1 text-xs">
                        <span className="rounded bg-zinc-100 px-2 py-0.5 font-medium text-ink">{s.price ? money(s.price, s.currency) : "Price not listed"}</span>
                        {s.compareAt && <s className="px-1 py-0.5 text-zinc-500">{money(s.compareAt, s.currency)}</s>}
                        <span className={`rounded px-2 py-0.5 ${s.inStock ? "bg-emerald-500/15 text-emerald-700" : "bg-black/70 text-white"}`}>{s.inStock ? "In stock" : "Sold out"}</span>
                        {s.variants.length > 1 && <span className="rounded bg-zinc-100 px-2 py-0.5">{inCount}/{s.variants.length} variants in stock</span>}
                      </div>
                    )}
                    {days.length > 1 && (
                      <div className="mt-2 flex items-end gap-0.5" aria-label="Variants in stock, last 14 checks">
                        {days.map((p) => (
                          <span key={p.d} title={`${p.d}: ${p.inStock ? `${p.variantsIn}/${p.variants} in stock` : "sold out"}, ${money(p.price, s?.currency)}`} className={`w-2 rounded-sm ${p.inStock ? "bg-cyan" : "bg-zinc-300"}`} style={{ height: `${6 + (p.variants ? (p.variantsIn / p.variants) * 14 : p.inStock ? 14 : 0)}px` }} />
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
            {ready && max !== 0 && tracks.length === 0 && <p className="text-sm text-zinc-500">Nothing tracked yet.</p>}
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
