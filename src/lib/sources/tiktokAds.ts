import "server-only";
import { runActor } from "@/lib/apify";
import type { VideoData } from "@/lib/types";

type RawTTAd = {
  id: string; ad_title?: string; brand_name?: string; cost?: number; cost_readable?: string; ctr?: number; ctr_readable?: string;
  like?: number; industry_key?: string; objective_key?: string;
  video_info?: { duration?: number; cover?: string; video_url?: Record<string, string> };
};

const COUNTRY = (c: string) => (c === "ALL" ? "US" : c === "GB" ? "GB" : c);

/** Keyword-matched top ads from TikTok Creative Center: last 30 days first, then the last 180 days and a shorter related keyword, since the 30-day list rarely matches a niche product. */
export async function searchTikTokAds(query: string, country: string, limit = 20, related?: string) {
  const run = (search_query: string, period: string) =>
    runActor<RawTTAd>("codebyte~tiktok-creative-center-top-ads", { country: [COUNTRY(country)], period, sort_by: "impression", search_query, limit }, 0.06, 60);
  const settled = await Promise.allSettled([run(query, "30"), run(query, "180"), ...(related && related !== query ? [run(related, "180")] : [])]);
  // All runs failing is an outage, not "no ads": throw so the empty result is not cached.
  if (settled.every((r) => r.status === "rejected")) throw (settled[0] as PromiseRejectedResult).reason;
  const runs = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const items = runs.flatMap((r) => r.items);
  const costUsd = runs.reduce((s, r) => s + r.costUsd, 0);
  const matched = items.length > 0;
  const seen = new Set<string>();
  const ads: VideoData[] = items
    .filter((a) => a?.id && !seen.has(a.id) && seen.add(a.id))
    .map((a) => {
      const v = a.video_info?.video_url ?? {};
      return {
        platform: "tiktok_ads" as const,
        externalId: a.id,
        url: `https://ads.tiktok.com/business/creativecenter/topads/${a.id}/pc/en`,
        title: a.ad_title ?? "",
        thumbnail: a.video_info?.cover,
        videoUrl: v["720p"] ?? v["480p"] ?? v["360p"] ?? v["1080p"],
        views: 0,
        likes: a.like ?? 0,
        comments: 0,
        shares: null,
        publishedAt: new Date().toISOString(),
        creator: a.brand_name ?? "",
        duration: a.video_info?.duration ?? 0,
        sponsored: true,
        ctr: a.ctr,
        ctrLabel: a.ctr_readable,
        budget: a.cost_readable,
        objective: a.objective_key?.replace("campaign_objective_", "").replace(/_/g, " "),
      };
    });
  return { ads, costUsd, matched };
}
