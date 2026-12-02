import assert from "node:assert/strict";
import test from "node:test";
import { productLinks, productUrl, rankProducts, winScore } from "../src/lib/products.ts";
import type { AdData } from "../src/lib/types.ts";

const ad = (linkUrl: string, o: Partial<AdData> = {}) => ({ linkUrl, daysRunning: 10, variantCount: 1, isActive: true, libraryUrl: `lib:${linkUrl}`, ...o }) as AdData;
const NOW = Date.parse("2026-12-02T00:00:00Z");

test("product links are normalized to origin + handle and marketplaces are skipped", () => {
  assert.deepEqual(productUrl("https://www.Store.com/collections/x/products/Car-Vac?variant=1&utm=fb"), { url: "https://www.store.com/products/car-vac", domain: "store.com", handle: "car-vac" });
  assert.equal(productUrl("https://www.amazon.com/products/x"), null);
  assert.equal(productUrl("https://store.com/collections/all"), null);
  assert.equal(productUrl("not a url"), null);
});

test("ads are grouped per product page and off-topic ads are dropped", () => {
  const ads = [ad("https://a.com/products/vac?v=1", { daysRunning: 5, variantCount: 3 }), ad("https://a.com/products/vac", { daysRunning: 40, isActive: false }), ad("https://b.com/products/other"), ad("https://c.com/products/off")];
  const links = productLinks(ads, (x) => (x.linkUrl?.includes("c.com") ? 10 : undefined));
  assert.deepEqual(links.map((l) => [l.url, l.ads, l.variants, l.maxDays, l.libraryUrl]), [
    ["https://a.com/products/vac", 2, 4, 40, "lib:https://a.com/products/vac"],
    ["https://b.com/products/other", 1, 1, 10, "lib:https://b.com/products/other"],
  ]);
});

test("win score rewards long-running, heavily varied, widely copied, live and new products", () => {
  assert.equal(winScore({ maxDays: 60, variants: 20, stores: 5, active: true, publishedAt: "2026-11-01T00:00:00Z" }, NOW), 100);
  assert.equal(winScore({ maxDays: 0, variants: 0, stores: 1, active: false }, NOW), 0);
  assert.equal(winScore({ maxDays: 30, variants: 1, stores: 1, active: false, publishedAt: "2025-01-01T00:00:00Z" }, NOW), 23);
});

test("the same product across stores is merged by handle or cleaned title and ranked first", () => {
  const links = productLinks([
    ad("https://one.com/products/high-power-gds", { daysRunning: 70, variantCount: 5 }),
    ad("https://two.com/products/high-power-gds", { daysRunning: 20 }),
    ad("https://three.com/products/cordless-vac", { daysRunning: 9 }),
    ad("https://solo.com/products/lamp", { daysRunning: 3, isActive: false }),
    ad("https://gone.com/products/not-shopify"),
  ]);
  const found = [
    { url: "https://one.com/products/high-power-gds", title: "⏳50% off⏰Cordless car vacuum", price: 2999, compareAt: 5999, inStock: true, publishedAt: "2026-10-01T00:00:00Z", image: "img1" },
    { url: "https://two.com/products/high-power-gds", title: "Cordless car vacuum", price: 3999, inStock: false },
    { url: "https://three.com/products/cordless-vac", title: "Limited-time Cordless Car Vacuum!", price: 4999, inStock: true },
    { url: "https://solo.com/products/lamp", title: "Sunset lamp", price: 1999, inStock: true },
  ];
  const ranked = rankProducts(links, found, NOW);
  assert.equal(ranked.length, 2);
  const [vac, lamp] = ranked;
  assert.deepEqual(vac.stores.map((s) => s.domain), ["one.com", "two.com", "three.com"]);
  assert.equal(vac.url, "https://one.com/products/high-power-gds");
  assert.deepEqual([vac.minPrice, vac.maxPrice, vac.ads, vac.variants, vac.maxDays, vac.inStock, vac.image], [2999, 4999, 3, 7, 70, true, "img1"]);
  assert.equal(vac.label, "Strong signals");
  assert.equal(lamp.label, "Early");
});

test("a link with broken percent encoding is kept without throwing", () => {
  assert.equal(productUrl("https://a.com/products/vac%E0")?.handle, "vac%e0");
});

test("the price range only uses stores listing in the lead store's currency", () => {
  const links = productLinks([ad("https://us.com/products/vac", { variantCount: 3 }), ad("https://uk.com/products/vac")]);
  const [p] = rankProducts(links, [
    { url: "https://us.com/products/vac", title: "Vac", price: 3999, currency: "USD", inStock: true },
    { url: "https://uk.com/products/vac", title: "Vac", price: 2500, currency: "GBP", inStock: true },
  ], NOW);
  assert.deepEqual([p.minPrice, p.maxPrice, p.currency, p.stores.length], [3999, 3999, "USD", 2]);
});

test("an unpriced lead store falls back to a priced store's currency", () => {
  const links = productLinks([ad("https://us.com/products/vac", { variantCount: 3 }), ad("https://uk.com/products/vac")]);
  const [p] = rankProducts(links, [
    { url: "https://us.com/products/vac", title: "Vac", price: 0, currency: "USD", inStock: true },
    { url: "https://uk.com/products/vac", title: "Vac", price: 2500, currency: "GBP", inStock: true },
  ], NOW);
  assert.deepEqual([p.minPrice, p.maxPrice, p.currency], [2500, 2500, "GBP"]);
});

test("the same dropship product on several stores is one card", async () => {
  const { sameProduct } = await import("../src/lib/products.ts");
  const m = (handle: string, title: string, image?: string) => ({ link: { handle }, product: { url: "", title, image, price: 1, inStock: true } });
  const img = (shop: string) => `https://cdn.shopify.com/s/files/1/${shop}/files/1457587270921337-c3ae50fe-6874.jpg?v=1`;
  assert.ok(sameProduct(m("a", "🚗 LIMITED-TIME 50% OFF! Cordless Car Vacuum", img("1")), m("b", "Car Vacuum Cordless Mini", img("2"))));
  assert.ok(!sameProduct(m("a", "Cordless Car Vacuum", img("1")), m("b", "Mini duster", img("2"))));
  assert.ok(!sameProduct(m("a", "Magnetic Phone Case for iPhone 15 Pro Black"), m("b", "Magnetic Phone Case for iPhone 14 Pro Black")));
  assert.ok(sameProduct(m("a", "🚗💨 50% OFF NOW! High-Power Cordless Vacuum Cleaner Kit for Car – 10000Pa"), m("b", "High-Power Cordless Vacuum Cleaner Kit for Car")));
  assert.ok(!sameProduct(m("a", "Cordless car vacuum 10000Pa suction lightweight"), m("b", "Car seat organizer with tablet holder")));
  assert.ok(!sameProduct(m("a", "Car vacuum", "https://cdn/x/files/a.jpg"), m("b", "Cat brush", "https://cdn/y/files/a.jpg")));
  const { plainTitle } = await import("../src/lib/products.ts");
  assert.equal(plainTitle("⏳Limited-time 50% off⏰Cordless car vacuum"), "Limited-time 50% off Cordless car vacuum");
});
