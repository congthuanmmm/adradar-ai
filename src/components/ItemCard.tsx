"use client";

import type { AdData, Item, VideoData } from "@/lib/types";
import { ago, fmt } from "@/components/format";
import { SCALE_STYLE, scaleLabel } from "@/lib/scaling";

export default function ItemCard({ item, onTeardown, onSave, busy, pagesRunning = 1 }: { item: Item; onTeardown?: () => void; onSave?: () => void; busy?: boolean; pagesRunning?: number }) {
  const ad = item.kind === "ad" ? (item.data as AdData) : null;
  const v = item.kind === "video" ? (item.data as VideoData) : null;
  const thumb = item.data.thumbnail;
  const link = ad ? ad.libraryUrl : v!.url;
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <a href={link} target="_blank" rel="noreferrer" className="relative block aspect-[9/12] bg-zinc-100">
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
        )}
        <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
          {item.platform === "meta" ? "Meta Ad" : item.platform === "tiktok" ? "TikTok" : "YT Shorts"}
        </span>
        {ad && (
          <span className={`absolute right-2 top-2 rounded px-2 py-0.5 text-xs font-medium ${SCALE_STYLE[scaleLabel(ad, pagesRunning)]}`} title="Signal from days running, variants and Pages using the same copy">
            {scaleLabel(ad, pagesRunning)}
          </span>
        )}
        {v?.sponsored && <span className="absolute right-2 top-2 rounded bg-amber-500 px-2 py-0.5 text-xs text-white">Sponsored</span>}
        {item.relevance != null && item.relevance < 40 && <span className="absolute bottom-2 left-2 rounded bg-zinc-800/70 px-2 py-0.5 text-xs text-white">Low relevance</span>}
      </a>
      <div className="flex flex-1 flex-col gap-2 p-3 text-sm">
        {ad ? (
          <>
            <div className="font-medium">{ad.pageName}</div>
            <p className="line-clamp-3 text-zinc-600">{ad.body || ad.title}</p>
            <div className="flex flex-wrap gap-1 text-xs">
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700" title="Signal only, not proof of profitability">{ad.daysRunning}d running</span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">{ad.variantCount} variants</span>
              {pagesRunning > 1 && <span className="rounded bg-zinc-100 px-2 py-0.5">{pagesRunning} pages</span>}
              <span className="rounded bg-zinc-100 px-2 py-0.5">{ad.funnel}</span>
            </div>
          </>
        ) : (
          <>
            <p className="line-clamp-2 font-medium">{v!.title}</p>
            <div className="text-xs text-zinc-500">@{v!.creator} · {ago(v!.publishedAt)} · {v!.duration}s</div>
            <div className="flex gap-3 text-xs text-zinc-700">
              <span>▶ {fmt(v!.views)}</span><span>♥ {fmt(v!.likes)}</span><span>💬 {fmt(v!.comments)}</span>{v!.shares != null && <span>↗ {fmt(v!.shares)}</span>}
            </div>
          </>
        )}
        <div className="mt-auto flex gap-2 pt-2">
          {onTeardown && (
            <button disabled={busy} onClick={onTeardown} className="flex-1 rounded-md bg-indigo-600 px-2 py-1.5 text-xs font-medium text-white disabled:opacity-50">
              {busy ? "Analyzing…" : "AI Teardown"}
            </button>
          )}
          {onSave && <button onClick={onSave} className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs">Save</button>}
        </div>
      </div>
    </div>
  );
}
