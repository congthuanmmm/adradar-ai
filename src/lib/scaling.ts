import type { AdData } from "@/lib/types";

export type ScaleLabel = "Scaling" | "Evergreen" | "Testing" | "Active";

// Heuristic signals from public Ad Library data only; not proof of spend or profit.
export function scaleLabel(ad: Pick<AdData, "daysRunning" | "variantCount">, pagesRunning = 1): ScaleLabel {
  if (ad.variantCount >= 5 || pagesRunning >= 3 || (ad.daysRunning >= 14 && ad.variantCount >= 2)) return "Scaling";
  if (ad.daysRunning >= 60) return "Evergreen";
  if (ad.daysRunning <= 7 && ad.variantCount <= 2) return "Testing";
  return "Active";
}

const creativeKey = (ad: Pick<AdData, "body" | "title">) => (ad.body || ad.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Number of distinct Pages in the list running the same creative copy as each ad. */
export function pagesRunningMap(ads: Pick<AdData, "externalId" | "body" | "title" | "pageId">[]) {
  const pages = new Map<string, Set<string>>();
  for (const a of ads) {
    const k = creativeKey(a);
    if (k.length < 20) continue;
    if (!pages.has(k)) pages.set(k, new Set());
    pages.get(k)!.add(a.pageId);
  }
  return new Map(ads.map((a) => [a.externalId, pages.get(creativeKey(a))?.size ?? 1]));
}

export const SCALE_STYLE: Record<ScaleLabel, string> = {
  Scaling: "bg-green-600 text-white",
  Evergreen: "bg-emerald-500/15 text-emerald-400",
  Testing: "bg-sky-500/15 text-sky-400",
  Active: "bg-zinc-100 text-zinc-700",
};

export const viewsPerDay = (v: { views: number; publishedAt: string }) =>
  v.views / Math.max(1, (Date.now() - new Date(v.publishedAt).getTime()) / 864e5 || 1);
