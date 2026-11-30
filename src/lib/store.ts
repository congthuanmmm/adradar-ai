import "server-only";
import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";

// TikTok CDN image/video links expire after ~24h, so its results must be refetched sooner.
const TTL_HOURS: Record<Platform, number> = { meta: 48, youtube: 48, tiktok: 20, reels: 20, facebook: 20, tiktok_ads: 20 };

export const cacheKey = (platform: Platform, query: string, country: string) =>
  createHash("sha256").update(`${platform}|${query.trim().toLowerCase()}|${country}`).digest("hex").slice(0, 32);

export async function upsertItems(platform: Platform, list: (AdData | VideoData)[]): Promise<Item[]> {
  if (!list.length) return [];
  const kind = platform === "meta" ? "ad" : "video";
  const rows = list.map((d) => ({ kind, platform, external_id: d.externalId, data: d, updated_at: new Date().toISOString() }));
  const { data, error } = await supabaseAdmin.from("items").upsert(rows, { onConflict: "platform,external_id" }).select("id, external_id");
  if (error) throw error;
  const idByExt = new Map((data ?? []).map((r) => [r.external_id, r.id as string]));
  return list.map((d) => ({ id: idByExt.get(d.externalId)!, kind, platform, data: d }));
}

export async function readCache(platform: Platform, query: string, country: string) {
  const { data } = await supabaseAdmin.from("search_cache").select("item_ids, meta, expires_at").eq("key", cacheKey(platform, query, country)).maybeSingle();
  if (!data || Date.parse(data.expires_at) < Date.now()) return null;
  const ids = data.item_ids as string[];
  if (!ids.length) return { items: [] as Item[], meta: data.meta };
  const { data: rows } = await supabaseAdmin.from("items").select("id, kind, platform, data").in("id", ids);
  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  const scores = (data.meta?.scores ?? {}) as Record<string, number>;
  const items = ids.map((id) => byId.get(id)).filter(Boolean).map((r) => ({ ...(r as Item), relevance: scores[r!.id] }));
  return { items, meta: data.meta };
}

export async function writeCache(platform: Platform, query: string, country: string, items: Item[], costUsd: number, meta: Record<string, unknown>) {
  await supabaseAdmin.from("search_cache").upsert({
    key: cacheKey(platform, query, country),
    platform, query: query.trim().toLowerCase(), country,
    item_ids: items.map((i) => i.id),
    meta, cost_usd: costUsd,
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + TTL_HOURS[platform] * 3600_000).toISOString(),
  });
}
