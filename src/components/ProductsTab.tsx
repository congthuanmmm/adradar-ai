"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Thumbnail from "@/components/Thumbnail";
import { authFetch } from "@/lib/hooks/useSession";
import type { WinningProduct } from "@/lib/products";

type State = { key: string; status: "loading" | "done" | "error"; products?: WinningProduct[]; links?: number; error?: string; code?: string };

const money = (cents: number, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
};

const LABEL_STYLE: Record<WinningProduct["label"], string> = {
  "Strong signals": "bg-emerald-500 text-white",
  Promising: "bg-amber-400 text-black",
  Early: "bg-black/70 text-white",
};

/** Shopify products the Meta ads of a finished search link to, fetched once per query when the tab opens. */
export default function ProductsTab({ token, query, country, runId, paid, ready }: { token?: string; query?: string; country?: string; runId?: number; paid: boolean; ready: boolean }) {
  const [state, setState] = useState<State | null>(null);
  const [tracked, setTracked] = useState<Record<string, string>>({});
  async function track(p: WinningProduct) {
    if (!token) return;
    setTracked((t) => ({ ...t, [p.url]: "…" }));
    const r = await authFetch(token, "/api/tracks", { method: "POST", body: JSON.stringify({ url: p.url, title: p.title, image: p.image }) });
    const j = await r.json().catch(() => ({}));
    setTracked((t) => ({ ...t, [p.url]: r.ok || /Already/.test(j.error ?? "") ? "Tracking" : (j.error ?? "Could not track") }));
  }
  useEffect(() => {
    if (!token || !paid) return;
    authFetch(token, "/api/tracks")
      .then((r) => (r.ok ? r.json() : {}))
      .then((j: { tracks?: { url: string }[] }) => setTracked((t) => ({ ...Object.fromEntries((j.tracks ?? []).map((x) => [x.url, "Tracking"])), ...t })))
      .catch(() => {});
  }, [token, paid]);
  const key = query && country ? `${query}|${country}|${runId ?? ""}` : "";

  useEffect(() => {
    if (!token || !paid || !ready || !key || state?.key === key) return;
    setState({ key, status: "loading" });
    authFetch(token, "/api/products", { method: "POST", body: JSON.stringify({ query, country }) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        setState(r.ok ? { key, status: "done", products: j.products ?? [], links: j.links ?? 0 } : { key, status: "error", error: j.error ?? "Could not load Shopify products", code: j.code });
      })
      .catch(() => setState({ key, status: "error", error: "Could not load Shopify products. Please try again." }));
  }, [token, paid, ready, key, query, country, state?.key]);

  if (!token) return <Note>Shopify winning products are on paid plans. <Link href="/login?next=/app" className="underline">Create a free account</Link> to try ViralOwl first.</Note>;
  if (!paid)
    return (
      <Note>
        <b className="text-ink">Shopify winning products are on paid plans.</b> We open the store pages your search&apos;s Meta ads link to and rank each product by how long and how hard it is advertised, and how many stores copy it.{" "}
        <Link href="/pricing" className="underline">See plans</Link>
      </Note>
    );
  if (!key) return <Note>Search a product first. We then rank the Shopify products its Meta ads link to.</Note>;
  if (!ready || state?.status === "loading" || state?.key !== key)
    return (
      <>
        <p className="mt-2 text-xs text-zinc-500">{ready ? "Opening the store pages linked from this search's Meta ads, about 30–60 seconds…" : "Waiting for the search to finish…"}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }).map((_, k) => <div key={k} className="aspect-[9/14] animate-pulse rounded-lg bg-zinc-100" />)}</div>
      </>
    );
  if (state.status === "error")
    return (
      <Note>
        {state.error}{" "}
        {state.code !== "NO_SEARCH" && <button type="button" onClick={() => setState(null)} className="underline">Try again</button>}
      </Note>
    );
  const products = state.products ?? [];
  if (!products.length)
    return <Note>{state.links ? "The product pages these ads link to are not public Shopify stores, or did not load." : "None of the Meta ads in this search link straight to a store product page. Try a more specific product name."}</Note>;

  return (
    <>
      <p className="mt-2 text-xs text-zinc-500">
        Shopify products that this search&apos;s Meta ads link to. The win score (0–100) uses public signals only: longest-running ad, ad variants, how many stores sell the same product, live ads and a recent launch. Sales and revenue are not public, so treat it as a lead, not proof.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {products.map((p) => (
          <div key={p.key} className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-surface">
            <a href={p.url} target="_blank" rel="noreferrer" className="relative block aspect-square bg-zinc-100">
              <Thumbnail src={p.image} className="h-full w-full" />
              <span className={`absolute left-2 top-2 rounded px-2 py-0.5 text-xs font-medium ${LABEL_STYLE[p.label]}`} title="Estimate from public ad and store signals">
                {p.score} · {p.label}
              </span>
              {!p.inStock && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">Sold out</span>}
            </a>
            <div className="flex flex-1 flex-col gap-2 p-3 text-sm">
              <p className="line-clamp-2 font-medium">{p.title}</p>
              <div className="text-xs text-zinc-600">
                <b className="text-ink">{!p.maxPrice ? "Price not listed" : p.minPrice === p.maxPrice ? money(p.minPrice, p.currency) : `${money(p.minPrice, p.currency)}–${money(p.maxPrice, p.currency)}`}</b>
                {p.compareAt && p.stores.length === 1 && <s className="ml-1 text-zinc-500">{money(p.compareAt, p.currency)}</s>}
              </div>
              <div className="flex flex-wrap gap-1 text-xs">
                <span className="rounded bg-cyan/10 px-2 py-0.5 text-ink">{p.maxDays}d longest ad</span>
                <span className="rounded bg-zinc-100 px-2 py-0.5">{p.ads} {p.ads === 1 ? "ad" : "ads"} · {p.variants} {p.variants === 1 ? "variant" : "variants"}</span>
                {p.stores.length > 1 && <span className="rounded bg-zinc-100 px-2 py-0.5">{p.stores.length} stores</span>}
                {p.active && <span className="rounded bg-zinc-100 px-2 py-0.5">Live ads</span>}
              </div>
              <p className="truncate text-xs text-zinc-500" title={p.stores.map((s) => s.domain).join(", ")}>
                {p.stores.map((s) => s.domain).slice(0, 3).join(", ")}{p.stores.length > 3 ? ` +${p.stores.length - 3}` : ""}
              </p>
              <div className="mt-auto flex gap-2 pt-2">
                <a href={p.url} target="_blank" rel="noreferrer" className="flex-1 rounded-md btn-grad px-2 py-1.5 text-center text-xs font-medium">Store page ↗</a>
                <a href={p.libraryUrl} target="_blank" rel="noreferrer" className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs">Ad ↗</a>
              </div>
              {tracked[p.url] === "Tracking" ? (
                <Link href="/app/tracker" className="rounded-md border border-cyan/40 bg-cyan/5 px-2 py-1.5 text-center text-xs">Tracking daily · open tracker</Link>
              ) : (
                <button type="button" onClick={() => track(p)} disabled={tracked[p.url] === "…"} className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs disabled:opacity-50" title="Daily price and stock alerts">
                  {tracked[p.url] === "…" ? "Adding…" : "Track price & stock"}
                </button>
              )}
              {tracked[p.url] && !["…", "Tracking"].includes(tracked[p.url]) && <p role="alert" className="text-xs text-red-400">{tracked[p.url]}</p>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 rounded-2xl border border-cyan/30 bg-cyan/5 p-4 text-sm text-zinc-600">{children}</p>;
}
