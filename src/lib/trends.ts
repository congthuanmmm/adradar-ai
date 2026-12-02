import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { addSpend, overDailyCap } from "@/lib/spend";
import { classifyTrends } from "@/lib/ai/gemini";
import { searchTikTok } from "@/lib/sources/tiktok";
import { searchReels } from "@/lib/sources/reels";
import { searchFacebookVideos } from "@/lib/sources/facebook";
import { searchYouTubeShorts } from "@/lib/sources/youtube";
import { searchMetaAds } from "@/lib/sources/meta";
import { FREE_TREND_PREVIEW, TREND_CATEGORIES, type TrendAds, type TrendVideo } from "@/lib/trendCategories";
import { VIRAL_WINDOW_DAYS } from "@/lib/site";
import type { VideoData } from "@/lib/types";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { BUCKET, bucketBytes, exists, HARD_CAP_BYTES, r2, r2Enabled } from "@/lib/r2";
import { download } from "@/lib/download";

export const TREND_SAMPLE_PER_PLATFORM = 10;
const CROSSREF = 2;
const AD_SAMPLE = 15;

async function platformVideos(q: string) {
  const runs: [string, () => Promise<VideoData[]>][] = [
    ["tiktok", async () => { const r = await searchTikTok(q, "US", 1); await addSpend(r.provider, r.costUsd, r.credits); return r.videos; }],
    ["reels", async () => { const r = await searchReels(q, false); await addSpend("apify-reels", r.costUsd); return r.videos; }],
    ["facebook", async () => { const r = await searchFacebookVideos(q, 20, VIRAL_WINDOW_DAYS); await addSpend("apify-facebook", r.costUsd); return r.videos; }],
    ["youtube", async () => { const r = await searchYouTubeShorts(q, "US"); await addSpend("youtube", 0, r.units); return r.videos; }],
  ];
  const res = await Promise.allSettled(runs.map(([, f]) => f()));
  const errors: Record<string, string> = {};
  const videos = res.flatMap((r, i) => {
    if (r.status === "rejected") { errors[runs[i][0]] = String((r.reason as Error)?.message ?? r.reason).slice(0, 200); return []; }
    return [...r.value].sort((a, b) => b.views - a.views).slice(0, TREND_SAMPLE_PER_PLATFORM);
  });
  const ok = runs.map(([p]) => p).filter((p) => !errors[p]);
  return { videos, errors, ok };
}

async function crossRef(product: string): Promise<TrendAds | null> {
  try {
    const { ads, costUsd } = await searchMetaAds(product, "US", AD_SAMPLE);
    await addSpend("apify-meta", costUsd);
    const stores = new Set(ads.map((a) => a.pageId));
    return {
      query: product,
      active: ads.length,
      capped: ads.length >= AD_SAMPLE,
      stores: stores.size,
      longestDays: Math.max(0, ...ads.map((a) => a.daysRunning)),
      top: [...ads].sort((a, b) => b.daysRunning - a.daysRunning).slice(0, 3).map((a) => ({ pageName: a.pageName, daysRunning: a.daysRunning, libraryUrl: a.libraryUrl })),
    };
  } catch {
    return null;
  }
}

/** One-off scan of a category across 4 platforms; replaces that category's rows. */
export async function scanCategory(slug: string) {
  const cat = TREND_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) throw new Error("Unknown category");
  const { videos, errors, ok } = await platformVideos(cat.query);
  if (await overDailyCap()) throw new Error("Daily spend cap reached after fetching videos");
  const byId = new Map(videos.map((v) => [`${cat.slug}:${v.platform}:${v.externalId}`, v]));
  const labels = await classifyTrends(cat.name, [...byId].map(([id, v]) => ({ id, text: `${v.title} (by ${v.creator})` })));
  const kept = labels
    .filter((l) => l.relevance >= 50 && byId.has(l.id))
    .map((l) => ({ l, v: byId.get(l.id)! }))
    .sort((a, b) => b.v.views - a.v.views);
  const ads = new Map<string, TrendAds | null>();
  const picks = kept.filter((k) => k.l.kind === "selling" && k.l.product).slice(0, CROSSREF);
  await Promise.all(picks.map(async (k) => ads.set(k.l.id, await crossRef(k.l.product))));
  const rows = kept.map(({ l, v }) => ({
    id: l.id,
    category: cat.slug,
    platform: v.platform,
    kind: l.kind,
    views: v.views,
    product: l.product || null,
    data: { url: v.url, title: v.title, thumbnail: v.thumbnail, creator: v.creator, publishedAt: v.publishedAt, likes: v.likes, comments: v.comments },
    ads: ads.get(l.id) ?? null,
  }));
  await backupThumbs(rows);
  const scannedAt = new Date().toISOString();
  if (rows.length) {
    const { error } = await supabaseAdmin.from("trend_videos").upsert(rows.map((r) => ({ ...r, scanned_at: scannedAt })));
    if (error) throw error;
  }
  // Drop stale rows only for platforms that answered this time, so a failed source keeps its last results.
  if (ok.length) await supabaseAdmin.from("trend_videos").delete().eq("category", cat.slug).in("platform", ok).lt("scanned_at", scannedAt);
  return { category: cat.slug, scanned: byId.size, kept: rows.length, crossRefs: picks.length, errors };
}

export const trendThumbKey = (id: string) => `trends/${id.replace(/[^\w-]/g, "_")}.jpg`;

/** TikTok and Meta CDN thumbnail links expire within days, so copy them to R2 and serve via /api/trends/thumb. */
async function backupThumbs(rows: { id: string; platform: string; data: { thumbnail?: string; thumbKey?: string } }[]) {
  if (!r2Enabled()) return;
  let used = await bucketBytes().catch(() => HARD_CAP_BYTES);
  const todo = rows.filter((r) => r.platform !== "youtube" && r.data.thumbnail);
  const one = async (r: (typeof todo)[number]) => {
    const key = trendThumbKey(r.id);
    try {
      if (!(await exists(key))) {
        const { bytes, type } = await download(r.data.thumbnail!, { maxBytes: 3 * 1024 * 1024, timeoutMs: 10_000 });
        if (used + bytes.length > HARD_CAP_BYTES) return;
        used += bytes.length;
        await r2().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: bytes, ContentType: type.startsWith("image/") ? type : "image/jpeg" }));
      }
      r.data.thumbKey = key;
    } catch {
      // keep the original CDN link; the card falls back to a placeholder if it has expired
    }
  };
  for (let i = 0; i < todo.length; i += 8) await Promise.all(todo.slice(i, i + 8).map(one));
}

type Row = { id: string; category: string; platform: string; kind: "selling" | "channel"; views: number; product: string | null; data: Omit<TrendVideo, "id" | "category" | "platform" | "kind" | "views" | "product" | "ads">; ads: TrendAds | null; scanned_at: string };

/** Anonymous visitors get the top FREE_TREND_PREVIEW per category; totals are always returned. */
export async function loadTrends(full: boolean, latestCategory?: string) {
  const query = supabaseAdmin.from("trend_videos").select("*");
  const { data } = await (latestCategory ? query.eq("category", latestCategory) : query).order("views", { ascending: false }).limit(1000);
  const stored = (data ?? []) as Row[];
  const scannedAt = stored.reduce((m, r) => (r.scanned_at > m ? r.scanned_at : m), "");
  // A failed platform retains its old rows for the app, but a current scan report only shows its own sample.
  const rows = latestCategory ? stored.filter((r) => r.scanned_at === scannedAt) : stored;
  const totals: Record<string, number> = {};
  const videos: TrendVideo[] = [];
  for (const r of rows) {
    totals[r.category] = (totals[r.category] ?? 0) + 1;
    if (!full && totals[r.category] > FREE_TREND_PREVIEW) continue;
    videos.push({ id: r.id, category: r.category, platform: r.platform, kind: r.kind, views: r.views, product: r.product, ads: r.ads, ...r.data, thumbnail: r.data.thumbKey ? `/api/trends/thumb?k=${encodeURIComponent(r.data.thumbKey)}` : r.data.thumbnail });
  }
  return { videos, totals, scannedAt, full };
}
