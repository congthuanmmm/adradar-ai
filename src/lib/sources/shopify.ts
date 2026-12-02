import "server-only";
import { runActor } from "@/lib/apify";
import type { StoreProduct } from "@/lib/products";

type RawProduct = {
  source?: { canonicalUrl?: string; currency?: string; publishedUTC?: number; createdUTC?: number };
  title?: string;
  fullyOutOfStock?: boolean;
  medias?: { type?: string; url?: string }[];
  variants?: { price?: { current?: number; previous?: number; stockStatus?: string } }[];
};

/** Public store data for Shopify product pages (Apify, residential proxy). Pages that are not Shopify come back empty. */
export async function fetchShopifyProducts(urls: string[]) {
  if (!urls.length) return { products: [] as StoreProduct[], costUsd: 0 };
  const { items, costUsd } = await runActor<RawProduct>(
    "autofacts~shopify",
    { startUrls: urls.map((url) => ({ url })), maxRequestsPerCrawl: urls.length, maxRecommendationsPerProduct: 0 },
    0.1,
    120,
  );
  const products: StoreProduct[] = [];
  for (const r of items) {
    const url = r.source?.canonicalUrl;
    if (!url || !r.title) continue;
    const prices = (r.variants ?? []).map((v) => v.price).filter((p) => p?.current);
    const cheapest = prices.reduce<(typeof prices)[number]>((a, p) => (!a || p!.current! < a.current! ? p : a), undefined);
    const published = r.source?.publishedUTC ?? r.source?.createdUTC;
    products.push({
      url,
      title: r.title.slice(0, 200),
      image: r.medias?.find((m) => m.type === "Image" && m.url)?.url,
      price: cheapest?.current ?? 0,
      compareAt: cheapest?.previous && cheapest.previous > (cheapest.current ?? 0) ? cheapest.previous : undefined,
      currency: r.source?.currency,
      inStock: !r.fullyOutOfStock,
      publishedAt: published ? new Date(published).toISOString() : undefined,
    });
  }
  return { products, costUsd };
}
