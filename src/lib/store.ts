import "server-only";
import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";
import type { WinningProduct } from "@/lib/products";
import { DEMO_QUERIES, isDemoQuery } from "@/lib/demoQueries";

// TikTok CDN image/video links expire after ~24h, so its results must be refetched sooner.
const TTL_HOURS: Record<Platform, number> = { meta: 48, youtube: 48, tiktok: 20, reels: 20, facebook: 20, tiktok_ads: 20 };

export const cacheKey = (platform: Platform | "shopify", query: string, country: string) =>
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

/** With `stale`, expired results are returned too (used when the live source fails). */
export async function readCache(platform: Platform, query: string, country: string, stale = false) {
  const { data } = await supabaseAdmin.from("search_cache").select("item_ids, meta, expires_at, created_at").eq("key", cacheKey(platform, query, country)).maybeSingle();
  if (!data || (!stale && Date.parse(data.expires_at) < Date.now())) return null;
  const ids = data.item_ids as string[];
  if (!ids.length) return { items: [] as Item[], meta: data.meta, savedAt: data.created_at as string };
  const { data: rows, error } = await supabaseAdmin.from("items").select("id, kind, platform, data").in("id", ids);
  if (error) return null;
  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  const scores = (data.meta?.scores ?? {}) as Record<string, number>;
  const industryIds = Array.isArray(data.meta?.industryIds) ? new Set(data.meta.industryIds as string[]) : null;
  const items = ids.map((id) => byId.get(id)).filter(Boolean).map((r) => {
    const item: Item = { ...(r as Item), relevance: scores[r!.id] };
    if (industryIds) item.data = { ...(item.data as VideoData), industry: industryIds.has(item.id) ? (data.meta.industry as string) : undefined };
    return item;
  });
  if (!items.length) return null;
  return { items, meta: data.meta, savedAt: data.created_at as string };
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


/** Latest saved results for a curated demo query on every platform, ignoring expiry: powers the no-signup demo search without any data spend. */
export async function readDemo(query: string, country: string) {
  if (!isDemoQuery(query)) return null;
  const { data } = await supabaseAdmin.from("search_cache").select("platform, item_ids, meta, created_at").eq("query", query.trim().toLowerCase()).eq("country", country).order("created_at", { ascending: false }).limit(30);
  const latest = new Map<Platform, { item_ids: string[]; meta: { scores?: Record<string, number> } | null; created_at: string }>();
  for (const r of data ?? []) if (!latest.has(r.platform as Platform)) latest.set(r.platform as Platform, r);
  const ids = [...latest.values()].flatMap((r) => r.item_ids);
  if (!ids.length) return null;
  const { data: rows } = await supabaseAdmin.from("items").select("id, kind, platform, data").in("id", ids);
  const byId = new Map((rows ?? []).map((r) => [r.id, r as Item]));
  const items: Partial<Record<Platform, Item[]>> = {};
  for (const [p, r] of latest) items[p] = r.item_ids.map((id) => byId.get(id)).filter((x): x is Item => !!x).map((i) => ({ ...i, relevance: r.meta?.scores?.[i.id] }));
  const savedAt = [...latest.values()].map((r) => r.created_at).sort().pop()!;
  return { items, savedAt };
}

/** Curated demo queries with saved results on at least 4 platforms in this country. */
export async function demoQueries(country: string, limit = 6) {
  const { data } = await supabaseAdmin.from("search_cache").select("query, platform").in("query", DEMO_QUERIES).eq("country", country).limit(600);
  const seen = new Map<string, Set<string>>();
  for (const r of data ?? []) (seen.get(r.query) ?? seen.set(r.query, new Set()).get(r.query)!).add(r.platform);
  return DEMO_QUERIES.filter((q) => (seen.get(q)?.size ?? 0) >= 4).slice(0, limit);
}

const PRODUCTS_TTL_HOURS = 48;

/** Ranked Shopify products saved for a query; `stale` also returns expired ones. */
export async function readProducts(query: string, country: string, stale = false) {
  const { data } = await supabaseAdmin.from("search_cache").select("meta, expires_at, created_at").eq("key", cacheKey("shopify", query, country)).maybeSingle();
  if (!data || (!stale && Date.parse(data.expires_at) < Date.now())) return null;
  return { products: (data.meta?.products ?? []) as WinningProduct[], links: Number(data.meta?.links ?? 0), savedAt: data.created_at as string, metaSavedAt: data.meta?.metaSavedAt as string | undefined };
}

/** `metaSavedAt` ties the ranking to the Meta results it was built from, so a fresher Meta search rebuilds it. */
export async function writeProducts(query: string, country: string, products: WinningProduct[], links: number, costUsd: number, metaSavedAt: string) {
  await supabaseAdmin.from("search_cache").upsert({
    key: cacheKey("shopify", query, country),
    platform: "shopify", query: query.trim().toLowerCase(), country,
    item_ids: [], meta: { products, links, metaSavedAt }, cost_usd: costUsd,
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + PRODUCTS_TTL_HOURS * 3600_000).toISOString(),
  });
}
