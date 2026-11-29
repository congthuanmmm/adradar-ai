import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { searchMetaAds } from "@/lib/sources/meta";
import { addSpend } from "@/lib/spend";
import type { AdData } from "@/lib/types";

export const MAX_WATCH = 3;
export type WatchKind = "domain" | "page" | "keyword";
export type WatchRow = { id: string; user_id: string; kind: WatchKind; value: string; label: string; last_snapshot: Snapshot | null };
type Snapshot = { ids: string[]; long: string[]; active: number; pages: number; checkedAt: string; top: { id: string; page: string; days: number; variants: number; thumb?: string; body: string }[] };

/** Normalizes user input to a watch target: a domain, a numeric Facebook Page ID, or a keyword. */
export function parseTarget(raw: string): { kind: WatchKind; value: string; label: string } | null {
  const v = raw.trim().slice(0, 120);
  if (v.length < 2) return null;
  const page =
    v.match(/facebook\.com\/(?:.*[?&]view_all_page_id=|profile\.php\?id=|(?:people|pages)\/[^/?#]+\/)(\d{5,})/)?.[1] ?? (/^\d{6,}$/.test(v) ? v : null);
  if (page) return { kind: "page", value: page, label: `Page ${page}` };
  const handle = v.match(/facebook\.com\/(?!(?:ads|people|pages|groups|watch|share|reel|events|marketplace|profile\.php)(?:[/?#]|$))([A-Za-z0-9.\-]{2,80})/i)?.[1];
  if (handle) {
    const name = handle.replace(/[.\-]+/g, " ").trim();
    return { kind: "keyword", value: name.toLowerCase(), label: name };
  }
  const dom = v.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
  if (/(^|\.)(facebook|fb|instagram)\.com$/.test(dom)) return null;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom) && !/\s/.test(v)) return { kind: "domain", value: dom, label: dom };
  return { kind: "keyword", value: v.toLowerCase(), label: v };
}

const hostOf = (u?: string) => {
  try {
    return u ? new URL(u).hostname.replace(/^www\./, "").toLowerCase() : "";
  } catch {
    return "";
  }
};

async function fetchAds(w: Pick<WatchRow, "kind" | "value">) {
  if (w.kind === "page") return searchMetaAds("", "ALL", 50, w.value);
  const r = await searchMetaAds(w.value, "ALL", 50);
  if (w.kind === "domain") r.ads = r.ads.filter((a) => hostOf(a.linkUrl) === w.value || hostOf(a.linkUrl).endsWith(`.${w.value}`));
  return r;
}

/** Checks one target, stores a snapshot and raises in-app alerts for new creative bursts and 30+ day runners. */
export async function checkWatch(w: WatchRow) {
  const { ads, costUsd } = await fetchAds(w);
  await addSpend("apify-meta", costUsd);
  const prev = w.last_snapshot;
  const ids = ads.map((a) => a.externalId);
  const long = ads.filter((a) => a.daysRunning > 30).map((a) => a.externalId);
  const snap: Snapshot = {
    ids, long, active: ads.length, pages: new Set(ads.map((a) => a.pageId)).size, checkedAt: new Date().toISOString(),
    top: ads.slice(0, 8).map((a: AdData) => ({ id: a.externalId, page: a.pageName, days: a.daysRunning, variants: a.variantCount, thumb: a.thumbnail, body: a.body.slice(0, 160) })),
  };
  const alerts: { kind: string; title: string; detail: Record<string, unknown> }[] = [];
  if (prev) {
    const since = Date.parse(prev.checkedAt) - 86400_000;
    const started = (a: AdData) => Date.parse(a.startDate);
    const fresh = ads.filter((a) => !prev.ids.includes(a.externalId) && started(a) >= since);
    if (fresh.length >= 3) alerts.push({ kind: "burst", title: `${w.label}: ${fresh.length} new ads since last check`, detail: { ids: fresh.slice(0, 10).map((a) => a.externalId) } });
    const crossed = ads.filter((a) => a.daysRunning > 30 && !prev.long.includes(a.externalId) && started(a) >= since - 30 * 86400_000);
    if (crossed.length) alerts.push({ kind: "long_runner", title: `${w.label}: ${crossed.length} ad${crossed.length > 1 ? "s" : ""} now running 30+ days`, detail: { ids: crossed.slice(0, 10).map((a) => a.externalId) } });
  } else {
    alerts.push({ kind: "baseline", title: `${w.label}: tracking ${ads.length} active ads${long.length ? `, ${long.length} running 30+ days` : ""}`, detail: {} });
  }
  if (alerts.length) await supabaseAdmin.from("watch_alerts").insert(alerts.map((a) => ({ ...a, watch_id: w.id, user_id: w.user_id })));
  await supabaseAdmin.from("watchlist").update({ last_checked_at: snap.checkedAt, last_snapshot: snap }).eq("id", w.id);
  return snap;
}
