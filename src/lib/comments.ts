import "server-only";
import { SC_PRICE_PER_CREDIT, scFetch } from "@/lib/sources/tiktok";
import type { VideoData } from "@/lib/types";

export type Comment = { text: string; likes: number };
export type RawComment = { text?: unknown; likes?: unknown };
export type CommentBatch = { comments: RawComment[]; costUsd: number; credits: number; units: number };

const PAGES = 2;
const MAX_LEN = 300;

/** Trims, drops empty or duplicate comments and keeps the most liked first. Commenter names never leave this function. */
export function prepComments(raw: RawComment[], limit = 400): Comment[] {
  const seen = new Set<string>();
  return raw
    .map((c) => ({ text: String(c.text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_LEN), likes: Number(c.likes) || 0 }))
    .filter((c) => c.text.length >= 2 && !seen.has(c.text.toLowerCase()) && seen.add(c.text.toLowerCase()))
    .sort((a, b) => b.likes - a.likes)
    .slice(0, limit);
}

async function youtube(v: VideoData): Promise<CommentBatch> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY missing");
  const p = new URLSearchParams({ part: "snippet", videoId: v.externalId, maxResults: "100", order: "relevance", textFormat: "plainText", key });
  const r = await fetch(`https://www.googleapis.com/youtube/v3/commentThreads?${p}`);
  if (r.status === 403 || r.status === 404) return { comments: [], costUsd: 0, credits: 0, units: 1 };
  if (!r.ok) throw new Error(`YouTube returned HTTP ${r.status}`);
  const j = await r.json();
  type T = { snippet: { topLevelComment: { snippet: { textDisplay?: string; likeCount?: number } } } };
  const comments = (j.items ?? []).map((t: T) => ({ text: t.snippet.topLevelComment.snippet.textDisplay, likes: t.snippet.topLevelComment.snippet.likeCount }));
  return { comments, costUsd: 0, credits: 0, units: 1 };
}

async function scrapeCreators(v: VideoData, path: string, likes: (c: Record<string, unknown>) => unknown): Promise<CommentBatch> {
  const comments: RawComment[] = [];
  let credits = 0;
  let cursor: string | undefined;
  for (let page = 0; page < PAGES; page++) {
    const params = new URLSearchParams({ url: v.url });
    if (cursor) params.set("cursor", cursor);
    let j;
    try {
      j = await scFetch(path, params, "Comment reading is paused right now");
    } catch (e) {
      if (comments.length) break;
      throw e;
    }
    const list: Record<string, unknown>[] = j.comments ?? [];
    credits += j.credits_charged ?? (list.length ? 1 : 0);
    comments.push(...list.map((c) => ({ text: c.text, likes: likes(c) })));
    cursor = j.cursor != null ? String(j.cursor) : undefined;
    if (!list.length || !cursor || j.end_of_pagination === true || j.has_more === 0 || j.has_more === false) break;
  }
  return { comments, costUsd: credits * SC_PRICE_PER_CREDIT, credits, units: 0 };
}

/** Public top comments for one video: YouTube via the Data API (free quota), TikTok and Reels via ScrapeCreators. */
export function fetchComments(v: VideoData): Promise<CommentBatch> {
  if (v.platform === "youtube") return youtube(v);
  if (v.platform === "tiktok") return scrapeCreators(v, "/v1/tiktok/video/comments", (c) => c.digg_count);
  if (v.platform === "reels") return scrapeCreators(v, "/v2/instagram/post/comments", (c) => c.comment_like_count ?? c.like_count);
  throw new Error(`Comments are not available for ${v.platform}`);
}
