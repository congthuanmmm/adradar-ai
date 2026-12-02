import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { addSpend, logProviderError, overDailyCap } from "@/lib/spend";
import { readCache, readProducts, writeProducts } from "@/lib/store";
import { fetchShopifyProducts } from "@/lib/sources/shopify";
import { productLinks, rankProducts } from "@/lib/products";
import { COUNTRIES } from "@/lib/site";
import { isPaidPlan } from "@/lib/plan";
import { sourceError } from "@/lib/sourceError";
import type { AdData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 180;

/** Shopify products that the Meta ads of a finished search link to, ranked by ad signals. Paid plans only; uses no search credit. */
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to see Shopify products" }, 401);
  const body = await req.json().catch(() => ({}));
  const query = String(body?.query ?? "").trim().slice(0, 80);
  const country = String(body?.country ?? "US");
  if (query.length < 2) return json({ error: "Enter a product or niche" }, 400);
  if (!COUNTRIES.some((c) => c.code === country)) return json({ error: "Unsupported country" }, 400);

  const { data: profile } = await supabaseAdmin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  if (!isPaidPlan(profile?.plan) && !isAdmin(user.email)) return json({ error: "Shopify products are on paid plans", code: "PAID_ONLY" }, 402);

  const meta = await readCache("meta", query, country, true);
  if (!meta) return json({ error: "Run a search for this product first", code: "NO_SEARCH" }, 404);
  const saved = await readProducts(query, country);
  if (saved && saved.metaSavedAt === meta.savedAt) return json({ ...saved, cached: true });
  const scores = (meta.meta?.scores ?? {}) as Record<string, number>;
  const idOf = new Map(meta.items.map((i) => [i.data as AdData, i.id]));
  const links = productLinks(meta.items.map((i) => i.data as AdData), (ad) => scores[idOf.get(ad)!]);
  if (!links.length) {
    await writeProducts(query, country, [], 0, 0, meta.savedAt);
    return json({ products: [], links: 0, cached: false });
  }
  if (await overDailyCap()) {
    const old = await readProducts(query, country, true);
    return old ? json({ ...old, cached: true }) : json({ error: "Daily data budget reached. Please try again tomorrow." }, 429);
  }
  try {
    const { products, costUsd } = await fetchShopifyProducts(links.map((l) => l.url));
    await addSpend("apify-shopify", costUsd);
    const ranked = rankProducts(links, products);
    await writeProducts(query, country, ranked, links.length, costUsd, meta.savedAt);
    return json({ products: ranked, links: links.length, cached: false });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    await logProviderError("shopify", msg);
    const old = await readProducts(query, country, true);
    return old ? json({ ...old, cached: true }) : json({ error: sourceError(msg) }, 502);
  }
}
