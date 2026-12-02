import { productUrl, type StoreProduct } from "@/lib/products";

export type TrackSnapshot = {
  price: number;
  compareAt?: number;
  currency?: string;
  inStock: boolean;
  variants: { id: string; title: string; inStock: boolean }[];
  checkedAt: string;
};
export type TrackPoint = { d: string; price: number; inStock: boolean; variantsIn: number; variants: number };
export type TrackEvent = { kind: "baseline" | "sold_out" | "restocked" | "price_drop" | "price_up" | "variants_sold_out" | "variants_restocked"; title: string; detail: Record<string, unknown> };

export const HISTORY_DAYS = 60;

const money = (cents: number, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
};

export function snapshotOf(p: StoreProduct, now = new Date()): TrackSnapshot {
  return {
    price: p.price,
    compareAt: p.compareAt,
    currency: p.currency,
    inStock: p.inStock,
    variants: (p.variants ?? []).map(({ id, title, inStock }) => ({ id, title, inStock })),
    checkedAt: now.toISOString(),
  };
}

/** Finds the scraped record for a tracked URL: same store and handle. A store that redirects to another domain
 * still matches, but only when no other URL in the batch has that handle. */
export function matchProduct(url: string, found: StoreProduct[], batch: string[] = [url]) {
  const want = productUrl(url);
  if (!want) return undefined;
  const same = found.filter((p) => productUrl(p.url)?.handle === want.handle);
  const exact = same.find((p) => productUrl(p.url)?.domain === want.domain);
  if (exact) return exact;
  const shared = new Set(batch.map((u) => productUrl(u)).filter((p) => p?.handle === want.handle).map((p) => p!.domain));
  return same.length === 1 && shared.size === 1 ? same[0] : undefined;
}

/** Alerts for what changed since the last check; the first check records a baseline. */
export function trackEvents(label: string, prev: TrackSnapshot | null, next: TrackSnapshot): TrackEvent[] {
  const name = label.length > 60 ? `${label.slice(0, 57)}…` : label;
  const inCount = next.variants.filter((v) => v.inStock).length;
  if (!prev) {
    const stock = next.inStock ? (next.variants.length > 1 ? `${inCount}/${next.variants.length} variants in stock` : "in stock") : "sold out";
    return [{ kind: "baseline", title: `${name}: tracking at ${money(next.price, next.currency)}, ${stock}`, detail: {} }];
  }
  const events: TrackEvent[] = [];
  if (prev.inStock && !next.inStock) events.push({ kind: "sold_out", title: `${name} sold out`, detail: {} });
  if (!prev.inStock && next.inStock) events.push({ kind: "restocked", title: `${name} is back in stock`, detail: {} });
  if (prev.price > 0 && next.price > 0 && prev.price !== next.price && prev.currency === next.currency) {
    const pct = Math.round(((next.price - prev.price) / prev.price) * 100);
    events.push({
      kind: next.price < prev.price ? "price_drop" : "price_up",
      title: `${name}: price ${money(prev.price, prev.currency)} → ${money(next.price, next.currency)} (${pct > 0 ? "+" : ""}${pct}%)`,
      detail: { from: prev.price, to: next.price },
    });
  }
  if (next.inStock && prev.inStock) {
    const was = new Map(prev.variants.map((v) => [v.id, v.inStock]));
    const out = next.variants.filter((v) => !v.inStock && was.get(v.id) === true);
    const back = next.variants.filter((v) => v.inStock && was.get(v.id) === false);
    const list = (vs: { title: string }[]) => vs.slice(0, 3).map((v) => v.title).filter(Boolean).join(", ") + (vs.length > 3 ? ` +${vs.length - 3}` : "");
    if (out.length) events.push({ kind: "variants_sold_out", title: `${name}: ${out.length} variant${out.length > 1 ? "s" : ""} sold out${list(out) ? ` (${list(out)})` : ""}`, detail: { ids: out.map((v) => v.id) } });
    if (back.length) events.push({ kind: "variants_restocked", title: `${name}: ${back.length} variant${back.length > 1 ? "s" : ""} back in stock${list(back) ? ` (${list(back)})` : ""}`, detail: { ids: back.map((v) => v.id) } });
  }
  return events;
}

/** One point per day, newest last, capped at HISTORY_DAYS. */
export function addPoint(history: TrackPoint[], s: TrackSnapshot): TrackPoint[] {
  const point = { d: s.checkedAt.slice(0, 10), price: s.price, inStock: s.inStock, variantsIn: s.variants.filter((v) => v.inStock).length, variants: s.variants.length };
  return [...history.filter((p) => p.d !== point.d), point].slice(-HISTORY_DAYS);
}

type TrackMeta = { id: string; user_id: string; created_at: string; last_checked_at: string | null };

/** Tracks to re-check now: within each account's plan allowance (oldest tracks first), not checked since `cutoff`, least recently checked first. */
export function dueTracks(rows: TrackMeta[], limitOf: (userId: string) => number, cutoff: string, max: number) {
  const byUser = new Map<string, TrackMeta[]>();
  for (const r of rows) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]);
  const allowed = [...byUser].flatMap(([uid, rs]) => rs.sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, limitOf(uid)));
  return allowed
    .filter((r) => !r.last_checked_at || r.last_checked_at < cutoff)
    .sort((a, b) => (a.last_checked_at ?? "").localeCompare(b.last_checked_at ?? ""))
    .slice(0, max)
    .map((r) => r.id);
}
