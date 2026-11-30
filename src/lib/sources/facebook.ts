import "server-only";
import { runActor } from "@/lib/apify";
import { VIRAL_WINDOW_DAYS } from "@/lib/site";
import { parseCount, parseFbDate } from "@/lib/parse";
import type { VideoData } from "@/lib/types";

type RawFbVideo = {
  videoUrl?: string; title?: string; save_description?: string; relative_time_string?: string; video_duration_text?: string;
  video?: { id?: string }; thumbnail_image?: { uri?: string }; video_owner_profile?: { name?: string };
};

const seconds = (s?: string) => (s ?? "").split(":").reduce((a, x) => a * 60 + (Number(x) || 0), 0);

/** Organic Facebook videos and Reels from the last 14 days matching a keyword (Apify). */
export async function searchFacebookVideos(query: string, limit = 30) {
  const { items, costUsd } = await runActor<RawFbVideo>("apify~facebook-video-search-scraper", { searchTerm: query, resultsLimit: limit }, 0.25, 180);
  const cutoff = Date.now() - VIRAL_WINDOW_DAYS * 864e5;
  const seen = new Set<string>();
  const videos: VideoData[] = [];
  for (const r of items) {
    const id = r.video?.id;
    if (!id || !r.videoUrl || r.videoUrl.endsWith("undefined") || seen.has(id)) continue;
    const [when = "", views = ""] = (r.relative_time_string ?? "").split("·");
    const date = parseFbDate(when);
    if (!date || date.getTime() < cutoff) continue;
    seen.add(id);
    videos.push({
      platform: "facebook",
      externalId: id,
      url: r.videoUrl,
      title: (r.save_description || r.title || "").slice(0, 300),
      thumbnail: r.thumbnail_image?.uri,
      views: parseCount(views),
      likes: 0,
      comments: 0,
      shares: null,
      publishedAt: date.toISOString(),
      creator: r.video_owner_profile?.name ?? "",
      duration: seconds(r.video_duration_text),
      sponsored: false,
    });
  }
  return { videos: videos.sort((a, b) => b.views - a.views), costUsd };
}
