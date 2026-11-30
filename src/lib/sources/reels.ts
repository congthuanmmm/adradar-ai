import "server-only";
import { runActor } from "@/lib/apify";
import { REELS_FALLBACK_DAYS, VIRAL_WINDOW_DAYS } from "@/lib/site";
import type { VideoData } from "@/lib/types";

type RawReel = {
  id: string; code?: string; taken_at?: number; play_count?: number; ig_play_count?: number; like_count?: number; comment_count?: number;
  reshare_count?: number | null; video_duration?: number; product_type?: string; user?: { username?: string };
  caption?: { text?: string } | null; video_versions?: { url?: string }[]; image_versions2?: { candidates?: { url?: string }[] };
  display_uri?: string; thumbnail_url?: string;
};

/** Below this many Reels in the viral window, the window widens to REELS_FALLBACK_DAYS. */
const MIN_RECENT = 6;

/** Instagram Reels from the last 7 days matching a keyword (Apify). With `widen`, falls back to 30 days when the last 7 days are too thin; weekly trends pass false. */
export async function searchReels(query: string, widen = true) {
  const { items, costUsd } = await runActor<RawReel>("patient_discovery~instagram-search-reels", { query, maxPages: 1 }, 0.05, 60);
  const now = Date.now() / 1000;
  const recent = items.filter((r) => (r?.taken_at ?? 0) >= now - VIRAL_WINDOW_DAYS * 86400).length;
  const cutoff = now - (recent >= MIN_RECENT || !widen ? VIRAL_WINDOW_DAYS : REELS_FALLBACK_DAYS) * 86400;
  const seen = new Set<string>();
  const videos: VideoData[] = items
    .filter((r) => r?.code && (r.taken_at ?? 0) >= cutoff && !seen.has(r.code) && seen.add(r.code))
    .map((r) => ({
      platform: "reels" as const,
      externalId: r.code!,
      url: `https://www.instagram.com/reel/${r.code}/`,
      title: (r.caption?.text ?? "").slice(0, 300),
      thumbnail: r.image_versions2?.candidates?.[0]?.url || r.display_uri || r.thumbnail_url,
      videoUrl: r.video_versions?.[0]?.url,
      views: r.play_count ?? r.ig_play_count ?? 0,
      likes: r.like_count ?? 0,
      comments: r.comment_count ?? 0,
      shares: r.reshare_count ?? null,
      publishedAt: new Date((r.taken_at ?? 0) * 1000).toISOString(),
      creator: r.user?.username ?? "",
      duration: r.video_duration ?? 0,
      sponsored: false,
    }))
    .sort((a, b) => b.views - a.views);
  return { videos, costUsd };
}
