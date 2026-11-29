import "server-only";
import { analyzeHook, scoreRelevance } from "@/lib/ai/gemini";
import { searchReels } from "@/lib/sources/reels";
import { searchMetaAds } from "@/lib/sources/meta";
import { addSpend, getState, setState } from "@/lib/spend";

export const DEMO_PRODUCT = {
  name: "Mickey Christmas Glow Pajama Set",
  store: "wonder-color.shop",
  url: "https://www.wonder-color.shop/products/mickey-christmas-glow-pajama-set",
  niche: "Light-up Christmas pajamas",
  queries: ["glow pajama", "light up christmas pajamas"],
};

export type DemoSnapshot = {
  updatedAt: string;
  price: string | null;
  currency: string;
  publishedAt: string | null;
  sizes: number;
  activeAds: number;
  pages: number;
  new7d: number;
  firstSeen: string | null;
  daily: { day: string; n: number }[];
  hook?: { score: number; type: string; why: string[] };
  social?: { views: number; videos: number; top: number };
};

async function productJson() {
  const u = `${DEMO_PRODUCT.url}.json`;
  for (const url of [u, `https://r.jina.ai/${u}`]) {
    try {
      const t = await (await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Mozilla/5.0 AdRadarBot" } })).text();
      const i = t.indexOf('{"product"');
      if (i >= 0) return JSON.parse(t.slice(i)).product as { published_at: string; variants: { price: string; price_currency?: string }[] };
    } catch {}
  }
  return null;
}

/** Public Instagram Reels for the niche, last 14 days (views are what Instagram reports). */
async function socialViews() {
  try {
    const { videos, costUsd } = await searchReels(DEMO_PRODUCT.queries[0]);
    await addSpend("apify-reels", costUsd);
    const fresh = videos.filter((v) => v.publishedAt && Date.now() - Date.parse(v.publishedAt) < 14 * 86400_000);
    if (!fresh.length) return null;
    return { views: fresh.reduce((n, v) => n + (v.views ?? 0), 0), videos: fresh.length, top: Math.max(...fresh.map((v) => v.views ?? 0)) };
  } catch {
    return null;
  }
}

async function demoHook() {
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://adradar-ai.vercel.app";
    const res = await fetch(`${site}/demo/glow-pajama.mp4`, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
    const bytes = res?.ok
      ? Buffer.from(await res.arrayBuffer())
      : await import("node:fs/promises").then((fs) => fs.readFile(`${process.cwd()}/public/demo/glow-pajama.mp4`));
    const { data: h, costUsd } = await analyzeHook({ bytes, mime: "video/mp4" }, `Free-traffic video for ${DEMO_PRODUCT.name} (${DEMO_PRODUCT.niche}).`);
    await addSpend("gemini", costUsd);
    return { score: h.score, type: h.hook_type, why: h.why_it_works.slice(0, 3) };
  } catch {
    return null;
  }
}

export async function refreshDemo(): Promise<DemoSnapshot> {
  const prev = await getState<DemoSnapshot>("demo_snapshot");
  const runs = await Promise.all(DEMO_PRODUCT.queries.map((q) => searchMetaAds(q, "ALL", 80).catch(() => null)));
  const cost = runs.reduce((s, r) => s + (r?.costUsd ?? 0), 0);
  await addSpend("apify-meta", cost);
  const seen = new Map<string, (typeof runs)[number] extends infer R ? (R extends { ads: (infer A)[] } ? A : never) : never>();
  for (const r of runs) for (const a of r?.ads ?? []) seen.set(a.externalId, a);
  const text = (a: { title?: string; body: string; linkUrl?: string }) => `${a.title ?? ""} ${a.body} ${a.linkUrl ?? ""}`.toLowerCase();
  let ads = [...seen.values()].filter((a) => /pajama|pyjama|\bpjs?\b/.test(text(a)) && /glow|light|\bled\b|luminous/.test(text(a)));
  try {
    const scores = Object.fromEntries(await scoreRelevance("light-up or glow-in-the-dark Christmas pajama set (clothing product)", ads.map((a) => ({ id: a.externalId, text: `${a.pageName}: ${a.title ?? ""} ${a.body}`.slice(0, 400) }))));
    ads = ads.filter((a) => (scores[a.externalId] ?? 1) >= 0.5);
  } catch {}
  const now = Date.now();
  const starts = ads.map((a) => Date.parse(a.startDate)).filter(Number.isFinite);
  const daily = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(now - (13 - i) * 86400_000).toISOString().slice(0, 10);
    return { day, n: starts.filter((s) => new Date(s).toISOString().slice(0, 10) === day).length };
  });
  const [p, social, hook] = await Promise.all([productJson(), socialViews(), prev?.hook ? prev.hook : demoHook()]);
  const snap: DemoSnapshot = {
    updatedAt: new Date().toISOString(),
    price: p?.variants?.[0]?.price ?? prev?.price ?? null,
    currency: p?.variants?.[0]?.price_currency ?? prev?.currency ?? "USD",
    publishedAt: p?.published_at ?? prev?.publishedAt ?? null,
    sizes: p?.variants?.length ?? prev?.sizes ?? 0,
    activeAds: ads.length,
    pages: new Set(ads.map((a) => a.pageId || a.pageName)).size,
    new7d: starts.filter((s) => now - s < 7 * 86400_000).length,
    firstSeen: starts.length ? new Date(Math.min(...starts)).toISOString() : null,
    daily,
    hook: hook ?? undefined,
    social: social ?? prev?.social,
  };
  if (!ads.length && prev) return prev;
  await setState("demo_snapshot", snap);
  return snap;
}

export const getDemo = () => getState<DemoSnapshot>("demo_snapshot");
