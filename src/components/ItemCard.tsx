"use client";

import type { AdData, Item, VideoData } from "@/lib/types";
import { ago, fmt } from "@/components/format";
import { SCALE_STYLE, scaleLabel } from "@/lib/scaling";
import { Heart, MessageCircle, Play, Share2 } from "lucide-react";

export default function ItemCard({ item, onTeardown, onSave, busy, pagesRunning = 1 }: { item: Item; onTeardown?: () => void; onSave?: () => void; busy?: boolean; pagesRunning?: number }) {
  const ad = item.kind === "ad" ? (item.data as AdData) : null;
  const v = item.kind === "video" ? (item.data as VideoData) : null;
  const thumb = item.data.thumbnail;
  const link = ad ? ad.libraryUrl : v!.url;
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-surface">
      <a href={link} target="_blank" rel="noreferrer" className="relative block aspect-[9/12] bg-zinc-100">
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
        )}
        <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
          {{ meta: "Meta Ad", tiktok: "TikTok", youtube: "YT Shorts", reels: "IG Reels", facebook: "FB Reels", tiktok_ads: "TikTok Ad" }[item.platform]}
        </span>
        {ad && (
          <span className={`absolute right-2 top-2 rounded px-2 py-0.5 text-xs font-medium ${SCALE_STYLE[scaleLabel(ad, pagesRunning)]}`} title="Signal from days running, variants and Pages using the same copy">
            {scaleLabel(ad, pagesRunning)}
          </span>
        )}
        {v?.sponsored && v.platform !== "tiktok_ads" && <span className="absolute right-2 top-2 rounded bg-amber-500 px-2 py-0.5 text-xs text-white">Sponsored</span>}
        {item.relevance != null && item.relevance < 40 && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">Low relevance</span>}
      </a>
      <div className="flex flex-1 flex-col gap-2 p-3 text-sm">
        {ad ? (
          <>
            <div className="font-medium">{ad.pageName}</div>
            <p className="line-clamp-3 text-zinc-600">{ad.body || ad.title}</p>
            <div className="flex flex-wrap gap-1 text-xs">
              <span className="rounded bg-cyan/10 px-2 py-0.5 text-ink" title="Signal only, not proof of profitability">{ad.daysRunning}d running</span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">{ad.variantCount} variants</span>
              {pagesRunning > 1 && <span className="rounded bg-zinc-100 px-2 py-0.5">{pagesRunning} pages</span>}
              <span className="rounded bg-zinc-100 px-2 py-0.5">{ad.funnel}</span>
            </div>
          </>
        ) : (
          <>
            <p className="line-clamp-2 font-medium">{v!.title}</p>
            {v!.platform === "tiktok_ads" ? (
              <>
                <div className="text-xs text-zinc-500">{v!.creator || "TikTok advertiser"} · {Math.round(v!.duration)}s{v!.objective ? ` · ${v!.objective}` : ""}</div>
                <div className="flex flex-wrap gap-1 text-xs">
                  {v!.ctrLabel && <span className="rounded bg-cyan/10 px-2 py-0.5 text-ink">{v!.ctrLabel}</span>}
                  {v!.budget && <span className="rounded bg-zinc-100 px-2 py-0.5">{v!.budget}</span>}
                  <span className="rounded bg-zinc-100 px-2 py-0.5">♥ {fmt(v!.likes)}</span>
                </div>
              </>
            ) : (<>
            <div className="text-xs text-zinc-500">@{v!.creator} · {ago(v!.publishedAt)} · {Math.round(v!.duration)}s</div>
            <div className="flex gap-3 text-xs text-zinc-700">
              <span className="inline-flex items-center gap-1"><Play size={11} aria-label="views" />{fmt(v!.views)}</span>{v!.platform !== "facebook" && <><span className="inline-flex items-center gap-1"><Heart size={11} aria-label="likes" />{fmt(v!.likes)}</span><span className="inline-flex items-center gap-1"><MessageCircle size={11} aria-label="comments" />{fmt(v!.comments)}</span></>}{v!.shares != null && <span className="inline-flex items-center gap-1"><Share2 size={11} aria-label="shares" />{fmt(v!.shares)}</span>}
            </div>
            </>)}
          </>
        )}
        <div className="mt-auto flex gap-2 pt-2">
          {onTeardown && v && v.platform !== "youtube" && !v.videoUrl ? (
            <a href={v.url} target="_blank" rel="noreferrer" className="flex-1 rounded-md border border-zinc-300 px-2 py-1.5 text-center text-xs">Open on Facebook ↗</a>
          ) : onTeardown && (
            <button disabled={busy} onClick={onTeardown} className="flex-1 rounded-md btn-grad px-2 py-1.5 text-xs font-medium disabled:opacity-50">
              {busy ? "Analyzing…" : "AI Teardown"}
            </button>
          )}
          {onSave && <button onClick={onSave} className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs">Save</button>}
        </div>
      </div>
    </div>
  );
}
