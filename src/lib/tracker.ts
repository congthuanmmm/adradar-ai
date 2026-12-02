import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fetchShopifyProducts } from "@/lib/sources/shopify";
import { addSpend } from "@/lib/spend";
import { addPoint, matchProduct, snapshotOf, trackEvents, type TrackEvent, type TrackPoint, type TrackSnapshot } from "@/lib/tracking";

export type TrackRow = { id: string; user_id: string; url: string; title: string; last_snapshot: TrackSnapshot | null; history: TrackPoint[] | null };

/** Re-reads the tracked store pages in one Apify run, stores snapshots and raises alerts. Pages that did not load keep their last snapshot. */
export type Notice = { userId: string; title: string; url: string; events: TrackEvent[] };

export async function checkTracks(rows: TrackRow[]) {
  if (!rows.length) return { checked: 0, missing: 0, notices: [] as Notice[] };
  const urls = [...new Set(rows.map((r) => r.url))];
  const { products, costUsd } = await fetchShopifyProducts(urls);
  await addSpend("apify-shopify-track", costUsd);
  let checked = 0, missing = 0;
  const notices: Notice[] = [];
  for (const row of rows) {
    const p = matchProduct(row.url, products, urls);
    if (!p) {
      missing++;
      continue;
    }
    const snap = snapshotOf(p);
    const events = trackEvents(row.title, row.last_snapshot, snap);
    const news = events.filter((e) => e.kind !== "baseline");
    if (news.length) notices.push({ userId: row.user_id, title: row.title, url: row.url, events: news });
    if (events.length) await supabaseAdmin.from("product_alerts").insert(events.map((e) => ({ ...e, track_id: row.id, user_id: row.user_id })));
    await supabaseAdmin
      .from("product_tracks")
      .update({ last_checked_at: snap.checkedAt, last_snapshot: snap, history: addPoint(row.history ?? [], snap), ...(p.image ? { image: p.image } : {}) })
      .eq("id", row.id);
    checked++;
  }
  return { checked, missing, costUsd, notices };
}
