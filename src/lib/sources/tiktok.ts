import "server-only";
import { runActor } from "@/lib/apify";
import { getState, setState } from "@/lib/spend";
import { VIRAL_WINDOW_DAYS } from "@/lib/site";
import type { VideoData } from "@/lib/types";

type SCItem = {
  aweme_id: string;
  desc: string;
  desc_language?: string;
  create_time: number;
  author?: { unique_id?: string; nickname?: string };
  statistics: { play_count: number; digg_count: number; comment_count: number; share_count: number };
  video?: { duration?: number; cover?: { url_list?: string[] }; origin_cover?: { url_list?: string[] }; play_addr?: { url_list?: string[] }; download_no_watermark_addr?: { url_list?: string[] } };
  commerce_info?: { branded_content_type?: number; ad_source?: number };
  is_ads?: boolean;
  branded_content_accounts?: unknown[] | null;
  bottom_products?: unknown[] | null;
};

const SC_PRICE_PER_CREDIT = 0.002;

// TikTok serves HEIC covers first; Chrome/Firefox cannot render HEIC.
const browserImage = (...lists: (string[] | undefined)[]) => {
  const urls = lists.flatMap((l) => l ?? []);
  return urls.find((u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u)) ?? urls.find((u) => !/\.heic(\?|$)/i.test(u));
};

function fromSC(a: SCItem): VideoData {
  const user = a.author?.unique_id ?? "";
  const dur = a.video?.duration ?? 0;
  return {
    platform: "tiktok",
    externalId: a.aweme_id,
    url: `https://www.tiktok.com/@${user}/video/${a.aweme_id}`,
    title: a.desc,
    thumbnail: browserImage(a.video?.cover?.url_list, a.video?.origin_cover?.url_list),
    videoUrl: a.video?.download_no_watermark_addr?.url_list?.[0] ?? a.video?.play_addr?.url_list?.[0],
    views: a.statistics?.play_count ?? 0,
    likes: a.statistics?.digg_count ?? 0,
    comments: a.statistics?.comment_count ?? 0,
    shares: a.statistics?.share_count ?? 0,
    publishedAt: new Date(a.create_time * 1000).toISOString(),
    creator: user || a.author?.nickname || "",
    duration: dur > 1000 ? Math.round(dur / 1000) : dur,
    sponsored: Boolean(a.is_ads || (a.branded_content_accounts && a.branded_content_accounts.length) || (a.bottom_products && a.bottom_products.length)),
    language: a.desc_language,
  };
}

async function scSearch(query: string, country: string, pages: number) {
  const key = process.env.SCRAPECREATORS_API_KEY;
  if (!key) throw new Error("SCRAPECREATORS_API_KEY missing");
  const minCredits = Number(process.env.SC_MIN_CREDITS ?? "10");
  const state = await getState<{ remaining: number }>("scrapecreators");
  if (state && state.remaining <= minCredits) throw new Error(`ScrapeCreators credits at floor (${state.remaining})`);
  const out: SCItem[] = [];
  let cursor = 0;
  let credits = 0;
  for (let i = 0; i < pages; i++) {
    const p = new URLSearchParams({ query, date_posted: "this-month", sort_by: "relevance" });
    if (country !== "ALL") p.set("region", country);
    if (cursor) p.set("cursor", String(cursor));
    const r = await fetch(`https://api.scrapecreators.com/v1/tiktok/search/keyword?${p}`, { headers: { "x-api-key": key } });
    if (!r.ok) throw new Error(`ScrapeCreators ${r.status}`);
    const j = await r.json();
    credits += j.credits_charged ?? 1;
    if (typeof j.credits_remaining === "number") await setState("scrapecreators", { remaining: j.credits_remaining });
    for (const it of j.search_item_list ?? []) out.push(it.aweme_info ?? it);
    if (!j.has_more || !j.cursor) break;
    cursor = j.cursor;
  }
  return { items: out.map(fromSC), costUsd: credits * SC_PRICE_PER_CREDIT, credits };
}

type ApifyTT = {
  id: string; text: string; createTimeISO: string; webVideoUrl: string; playCount: number; diggCount: number;
  commentCount: number; shareCount: number; isAd?: boolean; isSponsored?: boolean; textLanguage?: string;
  authorMeta?: { name?: string }; videoMeta?: { duration?: number; coverUrl?: string; downloadAddr?: string };
};

async function apifySearch(query: string) {
  const { items, costUsd } = await runActor<ApifyTT>(
    "clockworks~tiktok-scraper",
    { searchQueries: [query], resultsPerPage: 30, searchSection: "/video", videoSearchDateFilter: "PAST_MONTH", shouldDownloadVideos: false, shouldDownloadCovers: false },
    // Apify rejects caps under $0.50 for this actor; it bills per result, so 30 results cost far less.
    0.5,
    240,
  );
  const vids: VideoData[] = items.filter((x) => x?.id).map((x) => ({
    platform: "tiktok",
    externalId: x.id,
    url: x.webVideoUrl,
    title: x.text,
    thumbnail: browserImage(x.videoMeta?.coverUrl ? [x.videoMeta.coverUrl] : undefined),
    videoUrl: x.videoMeta?.downloadAddr,
    views: x.playCount ?? 0,
    likes: x.diggCount ?? 0,
    comments: x.commentCount ?? 0,
    shares: x.shareCount ?? 0,
    publishedAt: x.createTimeISO,
    creator: x.authorMeta?.name ?? "",
    duration: x.videoMeta?.duration ?? 0,
    sponsored: Boolean(x.isAd || x.isSponsored),
    language: x.textLanguage,
  }));
  return { items: vids, costUsd };
}

export async function searchTikTok(query: string, country: string, pages = 2, allowFallback = true) {
  let provider = "scrapecreators";
  let res: { items: VideoData[]; costUsd: number; credits?: number };
  let fallbackReason: string | undefined;
  try {
    res = await scSearch(query, country, pages);
  } catch (e) {
    if (!allowFallback) throw e;
    fallbackReason = (e as Error).message;
    provider = "apify-tiktok";
    res = await apifySearch(query);
  }
  const cutoff = Date.now() - VIRAL_WINDOW_DAYS * 86400_000;
  const seen = new Set<string>();
  const videos = res.items
    .filter((v) => Date.parse(v.publishedAt) >= cutoff && !seen.has(v.externalId) && seen.add(v.externalId))
    .sort((a, b) => b.views - a.views);
  return { videos, costUsd: res.costUsd, provider, credits: res.credits ?? 0, fallbackReason };
}

/** Looks up a single TikTok video by URL via ScrapeCreators (1 credit). */
export async function tiktokVideoByUrl(url: string) {
  const key = process.env.SCRAPECREATORS_API_KEY;
  if (!key) throw new Error("SCRAPECREATORS_API_KEY missing");
  const minCredits = Number(process.env.SC_MIN_CREDITS ?? "10");
  const state = await getState<{ remaining: number }>("scrapecreators");
  if (state && state.remaining <= minCredits) throw new Error("TikTok lookups are paused right now");
  const r = await fetch(`https://api.scrapecreators.com/v2/tiktok/video?${new URLSearchParams({ url })}`, { headers: { "x-api-key": key } });
  if (!r.ok) throw new Error(`ScrapeCreators ${r.status}`);
  const j = await r.json();
  if (typeof j.credits_remaining === "number") await setState("scrapecreators", { remaining: j.credits_remaining });
  if (!j.aweme_detail?.aweme_id) throw new Error("Video not found");
  return { video: fromSC(j.aweme_detail), costUsd: (j.credits_charged ?? 1) * SC_PRICE_PER_CREDIT, credits: j.credits_charged ?? 1 };
}
