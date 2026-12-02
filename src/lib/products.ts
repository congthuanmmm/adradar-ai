import type { AdData } from "@/lib/types";

/** Ads that link straight to one store product page, grouped by that page. */
export type ProductLink = { url: string; domain: string; handle: string; ads: number; variants: number; maxDays: number; active: boolean; libraryUrl: string };

/** What the store page itself shows for a product (prices in cents). */
export type StoreProduct = { url: string; title: string; image?: string; price: number; compareAt?: number; currency?: string; inStock: boolean; publishedAt?: string; variants?: { id: string; title: string; price: number; inStock: boolean }[] };

/** One product, possibly sold by several stores, ranked by the ads pointing at it. */
export type WinningProduct = {
  key: string;
  title: string;
  image?: string;
  url: string;
  currency?: string;
  minPrice: number;
  maxPrice: number;
  compareAt?: number;
  inStock: boolean;
  publishedAt?: string;
  stores: { domain: string; url: string; price: number }[];
  ads: number;
  variants: number;
  maxDays: number;
  active: boolean;
  libraryUrl: string;
  score: number;
  label: "Strong signals" | "Promising" | "Early";
};

const MARKETPLACES = /(^|\.)(amazon|temu|alibaba|aliexpress|walmart|ebay|etsy|target|tiktok|facebook|instagram)\./i;

/** Normalizes a product page link to origin + /products/handle, dropping variants, tracking and collection paths. */
export function productUrl(link?: string) {
  if (!link) return null;
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  const handle = u.pathname.match(/\/products\/([^/?#]+)/)?.[1]?.toLowerCase();
  if (!handle || !/^https?:$/.test(u.protocol) || MARKETPLACES.test(u.hostname)) return null;
  const domain = u.hostname.replace(/^www\./, "").toLowerCase();
  let decoded = handle;
  try {
    decoded = decodeURIComponent(handle);
  } catch {}
  return { url: `https://${u.hostname.toLowerCase()}/products/${handle}`, domain, handle: decoded };
}

/** Product pages that relevant Meta ads link to, most-advertised first. Ads AI-scored as off-topic are skipped. */
export function productLinks(ads: AdData[], relevance: (ad: AdData) => number | undefined = () => undefined, limit = 25): ProductLink[] {
  const byUrl = new Map<string, ProductLink>();
  for (const ad of ads) {
    const r = relevance(ad);
    if (r != null && r < 40) continue;
    const p = productUrl(ad.linkUrl);
    if (!p) continue;
    const cur = byUrl.get(p.url);
    const days = ad.daysRunning ?? 0;
    if (!cur) byUrl.set(p.url, { ...p, ads: 1, variants: Math.max(1, ad.variantCount ?? 1), maxDays: days, active: !!ad.isActive, libraryUrl: ad.libraryUrl });
    else {
      cur.ads++;
      cur.variants += Math.max(1, ad.variantCount ?? 1);
      if (days > cur.maxDays) Object.assign(cur, { maxDays: days, libraryUrl: ad.libraryUrl });
      cur.active ||= !!ad.isActive;
    }
  }
  return [...byUrl.values()].sort((a, b) => b.variants - a.variants || b.maxDays - a.maxDays).slice(0, limit);
}

const cleanTitle = (t: string) => t.toLowerCase().replace(/\d+\s*%|\b(limited[- ]time|time[- ]limited|special|sale|now|off)\b/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const LOG21 = Math.log2(21);
/** Drop the emoji dropship stores stuff into titles. */
export const plainTitle = (t: string) => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, " ").replace(/\s{2,}/g, " ").trim() || t;
const words = (t: string) => new Set(cleanTitle(t).split(" ").filter((w) => w.length > 1));
/** Supplier photo file name, which dropship stores re-upload unchanged under their own CDN path. */
const imageKey = (url?: string) => {
  const name = url?.split("?")[0].split("/").pop()?.replace(/\.\w+$/, "").replace(/_\d+x\d*$/, "") ?? "";
  return name.length >= 16 ? name.toLowerCase() : "";
};

/** Same product on two stores: same handle or cleaned title; otherwise most title words shared with no conflicting model numbers, which a shared supplier photo relaxes. */
export function sameProduct(a: { link: { handle: string }; product: StoreProduct }, b: { link: { handle: string }; product: StoreProduct }) {
  if (a.link.handle === b.link.handle) return true;
  const ta = cleanTitle(a.product.title), tb = cleanTitle(b.product.title);
  if (ta && ta === tb) return true;
  const [small, big] = [words(a.product.title), words(b.product.title)].sort((x, y) => x.size - y.size);
  if ([...small].some((w) => /\d/.test(w) && !big.has(w))) return false;
  const overlap = small.size ? [...small].filter((w) => big.has(w)).length / small.size : 0;
  const ia = imageKey(a.product.image);
  if (ia && ia === imageKey(b.product.image)) return overlap >= 0.5;
  return small.size >= 4 && overlap >= 0.85;
}

/** 0-100 from public signals only: longest-running ad, ad volume, how many stores copy the product, live ads, and a recent launch. */
export function winScore(p: { maxDays: number; variants: number; stores: number; active: boolean; publishedAt?: string }, now = Date.now()) {
  const longevity = Math.min(p.maxDays / 60, 1) * 35;
  const volume = Math.min(Math.log2(1 + p.variants) / LOG21, 1) * 25;
  const copies = Math.min((p.stores - 1) / 4, 1) * 20;
  const live = p.active ? 10 : 0;
  const fresh = p.publishedAt && now - Date.parse(p.publishedAt) < 120 * 864e5 ? 10 : 0;
  return Math.round(longevity + volume + copies + live + fresh);
}

const label = (s: number): WinningProduct["label"] => (s >= 70 ? "Strong signals" : s >= 45 ? "Promising" : "Early");

/** Joins ad evidence with store data, merges the same product across stores (same handle or title), and ranks by win score. */
export function rankProducts(links: ProductLink[], found: StoreProduct[], now = Date.now()): WinningProduct[] {
  const byUrl = new Map<string, StoreProduct>();
  for (const f of found) {
    const p = productUrl(f.url);
    if (p) byUrl.set(p.url, f);
  }
  type Member = { link: ProductLink; product: StoreProduct };
  let groups: { handle: string; members: Member[] }[] = [];
  for (const link of links) {
    const product = byUrl.get(link.url);
    if (!product) continue;
    const m = { link, product };
    const hits = groups.filter((g) => g.members.some((x) => sameProduct(x, m)));
    if (!hits.length) groups.push({ handle: link.handle, members: [m] });
    else {
      hits[0].members.push(m, ...hits.slice(1).flatMap((g) => g.members));
      groups = groups.filter((g) => !hits.slice(1).includes(g));
    }
  }
  return groups
    .map(({ handle, members }) => {
      const lead = [...members].sort((a, b) => b.link.variants - a.link.variants || b.link.maxDays - a.link.maxDays)[0];
      const top = members.reduce((a, m) => (m.link.maxDays > a.link.maxDays ? m : a), members[0]);
      const priced = members.filter((m) => m.product.price > 0);
      const currency = (priced.find((m) => m === lead) ?? priced[0] ?? lead).product.currency;
      const prices = priced.filter((m) => m.product.currency === currency).map((m) => m.product.price);
      const published = members.map((m) => m.product.publishedAt).filter(Boolean).sort()[0];
      const stats = {
        ads: members.reduce((n, m) => n + m.link.ads, 0),
        variants: members.reduce((n, m) => n + m.link.variants, 0),
        maxDays: top.link.maxDays,
        active: members.some((m) => m.link.active),
        stores: new Set(members.map((m) => m.link.domain)).size,
        publishedAt: published,
      };
      const score = winScore(stats, now);
      return {
        key: handle,
        title: plainTitle(lead.product.title),
        image: lead.product.image ?? members.find((m) => m.product.image)?.product.image,
        url: lead.link.url,
        currency,
        minPrice: prices.length ? Math.min(...prices) : 0,
        maxPrice: prices.length ? Math.max(...prices) : 0,
        compareAt: lead.product.compareAt,
        inStock: members.some((m) => m.product.inStock),
        publishedAt: published,
        stores: members.map((m) => ({ domain: m.link.domain, url: m.link.url, price: m.product.price })),
        ads: stats.ads,
        variants: stats.variants,
        maxDays: stats.maxDays,
        active: stats.active,
        libraryUrl: top.link.libraryUrl,
        score,
        label: label(score),
      };
    })
    .sort((a, b) => b.score - a.score || b.variants - a.variants);
}
