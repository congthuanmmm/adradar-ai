import "server-only";
import { MAX_SHORT_SECONDS, VIRAL_WINDOW_DAYS } from "@/lib/site";
import type { VideoData } from "@/lib/types";

const API = "https://www.googleapis.com/youtube/v3";

function isoDuration(d: string) {
  const m = d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

export class QuotaError extends Error {}

async function readJson(response: Response) {
  const body = await response.json();
  if (!response.ok) {
    if (body?.error?.errors?.[0]?.reason === "quotaExceeded") throw new QuotaError("YouTube quota exceeded");
    throw new Error(`YouTube returned HTTP ${response.status}`);
  }
  return body;
}

export async function searchYouTubeShorts(query: string, country: string) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY missing");
  const after = new Date(Date.now() - VIRAL_WINDOW_DAYS * 86400_000).toISOString();
  const p = new URLSearchParams({
    part: "snippet", q: query, type: "video", order: "viewCount", videoDuration: "short",
    publishedAfter: after, maxResults: "50", relevanceLanguage: "en", key,
  });
  if (country !== "ALL") p.set("regionCode", country);
  const s = await fetch(`${API}/search?${p}`);
  const sj = await readJson(s);
  const ids: string[] = (sj.items ?? []).map((i: { id: { videoId: string } }) => i.id.videoId);
  if (!ids.length) return { videos: [] as VideoData[], units: 100 };
  const v = await fetch(`${API}/videos?${new URLSearchParams({ part: "snippet,statistics,contentDetails", id: ids.join(","), key })}`);
  const vj = await readJson(v);
  const cutoff = Date.now() - VIRAL_WINDOW_DAYS * 86400_000;
  type YV = {
    id: string;
    snippet: { title: string; publishedAt: string; channelTitle: string; thumbnails: Record<string, { url: string }>; defaultAudioLanguage?: string; defaultLanguage?: string };
    statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
    contentDetails: { duration: string };
  };
  const videos: VideoData[] = (vj.items ?? [])
    .map((x: YV) => ({
      platform: "youtube" as const,
      externalId: x.id,
      url: `https://www.youtube.com/shorts/${x.id}`,
      title: x.snippet.title,
      thumbnail: (x.snippet.thumbnails.high ?? x.snippet.thumbnails.medium ?? x.snippet.thumbnails.default)?.url,
      views: Number(x.statistics.viewCount ?? 0),
      likes: Number(x.statistics.likeCount ?? 0),
      comments: Number(x.statistics.commentCount ?? 0),
      shares: null,
      publishedAt: x.snippet.publishedAt,
      creator: x.snippet.channelTitle,
      duration: isoDuration(x.contentDetails.duration),
      sponsored: false,
      language: x.snippet.defaultAudioLanguage ?? x.snippet.defaultLanguage,
    }))
    .filter((x: VideoData) => x.duration > 0 && x.duration <= MAX_SHORT_SECONDS && Date.parse(x.publishedAt) >= cutoff);
  return { videos, units: 101 };
}
