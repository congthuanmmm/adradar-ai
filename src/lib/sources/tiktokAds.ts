import "server-only";
import { runActor } from "@/lib/apify";
import type { VideoData } from "@/lib/types";

type RawTTAd = {
  id: string; ad_title?: string; brand_name?: string; cost?: number; cost_readable?: string; ctr?: number; ctr_readable?: string;
  like?: number; industry_key?: string; objective_key?: string;
  video_info?: { duration?: number; cover?: string; video_url?: Record<string, string> };
};

const COUNTRY = (c: string) => (c === "ALL" ? "US" : c === "GB" ? "GB" : c);
const ENGLISH = new Set(["ALL", "US", "GB", "CA", "AU", "NZ", "IE"]);
/** The actor's ad_language filter leaks other scripts; drop titles that are mostly non-Latin letters. */
const mostlyLatin = (s: string) => {
  const letters = s.match(/\p{L}/gu) ?? [];
  return letters.length === 0 || (s.match(/\p{Script=Latin}/gu) ?? []).length * 2 >= letters.length;
};

/** TikTok Creative Center industry filter ids (from the actor's input schema). */
export const TIKTOK_INDUSTRIES = {
  "Apparel & Accessories": "22000000000", Appliances: "16000000000", Apps: "20000000000", "Baby, Kids & Maternity": "12000000000",
  "Beauty & Personal Care": "14000000000", "Business Services": "24000000000", "E-Commerce (Non-app)": "30000000000", Education: "10000000000",
  "Financial Services": "13000000000", "Food & Beverage": "27000000000", Games: "25000000000", Health: "29000000000",
  "Home Improvement": "21000000000", "Household Products": "18000000000", "Life Services": "26000000000", "News & Entertainment": "23000000000",
  Pets: "19000000000", "Sports & Outdoor": "28000000000", "Tech & Electronics": "15000000000", Travel: "17000000000", "Vehicle & Transportation": "11000000000",
} as const;
export type TikTokIndustry = keyof typeof TIKTOK_INDUSTRIES;
export const TIKTOK_INDUSTRY_NAMES = Object.keys(TIKTOK_INDUSTRIES) as TikTokIndustry[];

/** Top ads from TikTok Creative Center. Its keyword search barely filters, so niche products rarely match; the product's industry top list (180 days, since small industries have few 30-day ads) is the dependable part. Keyword matches come first. */
export async function searchTikTokAds(query: string, country: string, limit = 20, industry?: TikTokIndustry | null) {
  const run = (filter: Record<string, unknown>) =>
    runActor<RawTTAd>("codebyte~tiktok-creative-center-top-ads", { country: [COUNTRY(country)], period: "30", sort_by: "impression", limit, ...filter }, 0.06, 60);
  const byIndustry = industry && { industry: [TIKTOK_INDUSTRIES[industry]], period: "180", ...(ENGLISH.has(country) && { ad_language: ["en"] }) };
  const settled = await Promise.allSettled([run({ search_query: query }), ...(byIndustry ? [run(byIndustry)] : [])]);
  // All runs failing is an outage, not "no ads": throw so the empty result is not cached.
  if (settled.every((r) => r.status === "rejected")) throw (settled[0] as PromiseRejectedResult).reason;
  const runs = settled.flatMap((r, i) => (r.status === "fulfilled" ? [{ ...r.value, fromIndustry: i === 1 }] : []));
  const items = runs.flatMap((r) => r.items.map((a) => ({ ...a, fromIndustry: r.fromIndustry })));
  const costUsd = runs.reduce((s, r) => s + r.costUsd, 0);
  const matched = items.some((a) => !a.fromIndustry);
  const offLanguage = (a: (typeof items)[number]) => a.fromIndustry && ENGLISH.has(country) && !mostlyLatin(a.ad_title ?? "");
  const industryIds = new Set(items.filter((a) => a.fromIndustry && !offLanguage(a)).map((a) => a.id));
  const seen = new Set<string>();
  const ads: VideoData[] = items
    .filter((a) => a?.id && !offLanguage(a) && !seen.has(a.id) && seen.add(a.id))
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
        ...(industry && industryIds.has(a.id) ? { industry } : {}),
      };
    });
  return { ads, costUsd, matched };
}
