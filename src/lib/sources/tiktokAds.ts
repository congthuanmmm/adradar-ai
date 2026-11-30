import "server-only";
import { runActor } from "@/lib/apify";
import type { VideoData } from "@/lib/types";

type RawTTAd = {
  id: string; ad_title?: string; brand_name?: string; cost?: number; cost_readable?: string; ctr?: number; ctr_readable?: string;
  like?: number; industry_key?: string; objective_key?: string;
  video_info?: { duration?: number; cover?: string; video_url?: Record<string, string> };
};

const COUNTRY = (c: string) => (c === "ALL" ? "US" : c === "GB" ? "GB" : c);

/** Top ads from TikTok Creative Center (last 30 days). Falls back to the country's top ads when a keyword has no match. */
export async function searchTikTokAds(query: string, country: string, limit = 20) {
  const base = { country: [COUNTRY(country)], period: "30", sort_by: "impression" };
  let { items, costUsd } = await runActor<RawTTAd>("codebyte~tiktok-creative-center-top-ads", { ...base, search_query: query, limit }, 0.06, 150);
  let matched = true;
  if (items.length < 3) {
    const more = await runActor<RawTTAd>("codebyte~tiktok-creative-center-top-ads", { ...base, limit }, 0.06, 150);
    items = [...items, ...more.items];
    costUsd += more.costUsd;
    matched = false;
  }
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
