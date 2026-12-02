"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorBox, Unlock, useFreeTool } from "@/components/free/shared";
import { parseTarget } from "@/lib/parse";
import { trackSeo } from "@/lib/seoEvents";
import { COUNTRIES } from "@/lib/site";
import { SCALE_STYLE, type ScaleLabel } from "@/lib/scaling";
import type { AdData } from "@/lib/types";

type Ad = AdData & { label: ScaleLabel; pagesRunning: number };
type Res = { summary: { total: number; pages: number; avgDays: number; scaling: number; video: number }; ads: Ad[]; locked: number };

export default function BrandAdsLookup() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [country, setCountry] = useState("US");
  const { data, error, loading, run, signedIn } = useFreeTool<Res>("/api/free/brand-ads");

  useEffect(() => {
    if (data) trackSeo("watchlist", "result", "brand-ads-lookup");
  }, [data]);

  const lookupTarget = parseTarget(submittedQuery);
  return (
    <div className="space-y-6">
      <form onSubmit={(e) => {
        e.preventDefault();
        if (loading) return;
        setSubmittedQuery(query.trim());
        void run({ query, country });
      }} className="flex flex-wrap gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="gymshark.com, facebook.com/… page link, or brand name" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-md border border-zinc-300 px-2 py-2">
          {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        <button disabled={loading || query.trim().length < 2} className="rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">
          {loading ? "Looking up…" : "Look up ads"}
        </button>
      </form>
      {loading && <p className="text-sm text-zinc-500">Scanning the Meta Ad Library. This usually takes 30–90s.</p>}
      <ErrorBox error={error} />
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {([["Active ads", data.summary.total], ["Pages", data.summary.pages], ["Avg days running", data.summary.avgDays], ["Scaling", data.summary.scaling], ["Video ads", data.summary.video]] as const).map(([k, v]) => (
              <div key={k} className="rounded-md border border-zinc-200 bg-surface p-3">
                <div className="text-2xl font-bold">{v}</div>
                <div className="text-xs text-zinc-500">{k}</div>
              </div>
            ))}
          </div>
          {data.summary.total === 0 && <p className="text-sm text-zinc-600">No active ads found. Try the brand name or the Facebook Page link instead.</p>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.ads.map((a) => {
              const pageId = typeof a.pageId === "string" && /^\d{6,20}$/.test(a.pageId) ? a.pageId : undefined;
              const target = pageId ?? lookupTarget?.value;
              const next = target ? `/app/watchlist?${new URLSearchParams({ target, from: "brand-ads-lookup" })}` : undefined;
              const label = pageId ? "Track this brand" : "Track search target";
              return (
                <div key={a.externalId} className="overflow-hidden rounded-lg border border-zinc-200 bg-surface text-sm">
                  <a href={a.libraryUrl} target="_blank" rel="noreferrer" className="block">
                    <div className="relative aspect-square bg-zinc-100">
                      {a.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      )}
                      <span className={`absolute left-2 top-2 rounded px-2 py-0.5 text-xs font-medium ${SCALE_STYLE[a.label]}`}>{a.label}</span>
                    </div>
                    <div className="p-3">
                      <div className="font-medium">{a.pageName}</div>
                      <p className="line-clamp-2 text-zinc-600">{a.body || a.title}</p>
                      <div className="mt-2 flex flex-wrap gap-1 text-xs">
                        <span className="rounded bg-cyan/10 px-2 py-0.5 text-ink">{a.daysRunning}d running</span>
                        <span className="rounded bg-zinc-100 px-2 py-0.5">{a.variantCount} variants</span>
                        {a.pagesRunning > 1 && <span className="rounded bg-zinc-100 px-2 py-0.5">{a.pagesRunning} pages</span>}
                      </div>
                    </div>
                  </a>
                  {next && <Link
                    href={signedIn ? next : `/login?mode=signup&next=${encodeURIComponent(next)}`}
                    onClick={() => trackSeo("watchlist", "cta", "brand-ads-lookup")}
                    aria-label={`${label}: ${pageId ? a.pageName : lookupTarget?.label}`}
                    className="block border-t border-zinc-200 px-3 py-2 font-medium text-ink underline-offset-2 hover:underline"
                  >{label}</Link>}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500">Labels are signals from public Ad Library data (days running, variants, pages using the same copy), not proof of spend or profit.</p>
          <Unlock locked={data.locked} what="ads" signedIn={signedIn} />
        </>
      )}
    </div>
  );
}
