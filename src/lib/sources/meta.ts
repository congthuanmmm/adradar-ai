import "server-only";
import { runActor } from "@/lib/apify";
import { classifyFunnel } from "@/lib/sources/funnel";
import type { AdData } from "@/lib/types";

type RawAd = {
  ad_archive_id: string;
  collation_count: number | null;
  is_active: boolean;
  page_id: string;
  page_name: string;
  start_date: number;
  end_date: number | null;
  reach_estimate: number | null;
  publisher_platform?: string[];
  snapshot: {
    page_profile_picture_url?: string;
    page_like_count?: number;
    body?: { text?: string } | null;
    title?: string | null;
    cta_text?: string | null;
    link_url?: string | null;
    display_format?: string;
    videos?: { video_hd_url?: string; video_sd_url?: string; video_preview_image_url?: string }[];
    images?: { original_image_url?: string; resized_image_url?: string }[];
    cards?: { video_hd_url?: string; video_sd_url?: string; video_preview_image_url?: string; original_image_url?: string; body?: string; link_url?: string }[];
  };
};

/** Exact plus fallback runs must finish inside the search route's per-source limit. */
const EXACT_TIMEOUT_SECS = 45;
const LOOSE_TIMEOUT_SECS = 60;
export const META_BUDGET_MS = (EXACT_TIMEOUT_SECS + LOOSE_TIMEOUT_SECS + 30) * 1000;

export async function searchMetaAds(query: string, country: string, max = 30, pageId?: string, exact = true) {
  const loose = () =>
    runActor<RawAd>(
      "igolaizola~facebook-ad-library-scraper",
      { ...(pageId ? { pageId } : { query }), country, activeStatus: "active", mediaType: "all", sortBy: "impressions", maxItems: max },
      0.1,
      LOOSE_TIMEOUT_SECS,
    );
  let items: RawAd[] = [];
  let costUsd = 0;
  if (!pageId && exact) {
    // Ad Library's default keyword search matches the words anywhere in long ad copy (mostly novels and quizzes), so the exact phrase goes first.
    const url = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(`"${query}"`)}&search_type=keyword_exact_phrase&media_type=all`;
    const exact = await runActor<RawAd>("curious_coder~facebook-ads-library-scraper", { urls: [{ url }], count: max, scrapeAdDetails: false }, 0.06, EXACT_TIMEOUT_SECS).catch(() => null);
    if (exact) ({ items, costUsd } = exact);
  }
  const exactIds = new Set(items.map((a) => a?.ad_archive_id));
  if (items.filter((a) => a?.ad_archive_id).length < Math.min(8, max)) {
    const more = await loose();
    items = [...items, ...more.items];
    costUsd += more.costUsd;
  }
  const now = Date.now() / 1000;
  const seen = new Set<string>();
  const ads: AdData[] = [];
  for (const a of items) {
    if (!a?.ad_archive_id || seen.has(a.ad_archive_id)) continue;
    seen.add(a.ad_archive_id);
    const s = a.snapshot ?? {};
    const card = s.cards?.[0];
    const vid = s.videos?.[0] ?? (card?.video_hd_url ? card : undefined);
    const body = s.body?.text || card?.body || "";
    const link = s.link_url || card?.link_url || undefined;
    const end = a.is_active ? now : a.end_date ?? now;
    ads.push({
      platform: "meta",
      externalId: a.ad_archive_id,
      pageName: a.page_name,
      pageId: a.page_id,
      pageAvatar: s.page_profile_picture_url,
      pageLikes: s.page_like_count,
      body,
      title: s.title ?? undefined,
      cta: s.cta_text ?? undefined,
      linkUrl: link,
      funnel: classifyFunnel(link, body),
      format: s.display_format ?? "UNKNOWN",
      videoUrl: vid?.video_hd_url || vid?.video_sd_url,
      thumbnail: vid?.video_preview_image_url || s.images?.[0]?.resized_image_url || s.images?.[0]?.original_image_url || card?.original_image_url,
      startDate: new Date(a.start_date * 1000).toISOString(),
      endDate: a.end_date ? new Date(a.end_date * 1000).toISOString() : undefined,
      daysRunning: Math.max(1, Math.ceil((end - a.start_date) / 86400)),
      variantCount: a.collation_count ?? 1,
      isActive: a.is_active,
      publisherPlatforms: a.publisher_platform ?? [],
      libraryUrl: `https://www.facebook.com/ads/library/?id=${a.ad_archive_id}`,
      reachEstimate: a.reach_estimate,
    });
  }
  ads.sort((x, y) => Number(exactIds.has(y.externalId)) - Number(exactIds.has(x.externalId)) || y.daysRunning - x.daysRunning || y.variantCount - x.variantCount);
  // Within exact matches, then within fallback matches, max 3 ads per advertiser come first so one brand cannot fill the list.
  const diverse = (group: typeof ads) => {
    const perPage = new Map<string, number>();
    const firstPass: typeof ads = [];
    const overflow: typeof ads = [];
    for (const a of group) {
      const n = (perPage.get(a.pageId ?? a.pageName) ?? 0) + 1;
      perPage.set(a.pageId ?? a.pageName, n);
      (n <= 3 || pageId ? firstPass : overflow).push(a);
    }
    return [...firstPass, ...overflow];
  };
  const ranked = [...diverse(ads.filter((a) => exactIds.has(a.externalId))), ...diverse(ads.filter((a) => !exactIds.has(a.externalId)))];
  return { ads: ranked.slice(0, max), costUsd };
}
