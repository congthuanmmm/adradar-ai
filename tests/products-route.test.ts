import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const state = { plan: "trial", saved: null as unknown, meta: null as unknown, capped: false, fetched: [] as string[][], writes: [] as unknown[][] };
Object.assign(globalThis, { productsTestState: state });

const mocks: Record<string, string> = {
  "lib/auth": `export const getUser = async () => ({ id: "user", email: "u@example.test" }); export const isAdmin = () => false; export const json = (body, status) => Response.json(body, { status });`,
  "lib/supabase/admin": `export const supabaseAdmin = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { plan: globalThis.productsTestState.plan } }) }) }) }) };`,
  "lib/spend": `export const overDailyCap = async () => globalThis.productsTestState.capped; export const addSpend = async () => {}; export const logProviderError = async () => {};`,
  "lib/store": `
    export const readProducts = async (_q, _c, stale) => stale ? null : globalThis.productsTestState.saved;
    export const writeProducts = async (...a) => { globalThis.productsTestState.writes.push(a); };
    export const readCache = async () => globalThis.productsTestState.meta;
  `,
  "lib/sources/shopify": `export const fetchShopifyProducts = async (urls) => { globalThis.productsTestState.fetched.push(urls); return { costUsd: 0.01, products: [{ url: urls[0], title: "Car vacuum", price: 3999, inStock: true }] }; };`,
  "lib/site": `export const COUNTRIES = [{ code: "US" }];`,
};
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    const mock = mocks[path];
    return nextResolve(mock ? `data:text/javascript,${encodeURIComponent(mock)}` : new URL(`${path}.ts`, base).href, context);
  },
});
const { POST } = await import("../src/app/api/products/route.ts");
hook.deregister();

const call = () => POST(new Request("https://example.test/api/products", { method: "POST", body: JSON.stringify({ query: "car vacuum", country: "US" }) }));
const ad = (id: string, linkUrl: string) => ({ id, data: { linkUrl, daysRunning: 30, variantCount: 2, isActive: true, libraryUrl: "lib" } });

test("free plans get a paid-only answer without calling the store source", async () => {
  state.plan = "trial";
  const r = await call();
  assert.equal(r.status, 402);
  assert.equal((await r.json()).code, "PAID_ONLY");
  assert.equal(state.fetched.length, 0);
});

test("paid plans need a finished search first", async () => {
  state.plan = "starter";
  state.meta = null;
  assert.equal((await call()).status, 404);
});

test("paid plans rank the product pages that relevant Meta ads link to, and cache them", async () => {
  state.plan = "pro";
  state.meta = { savedAt: "m1", items: [ad("a1", "https://shop.com/products/vac?v=2"), ad("a2", "https://off.com/products/x"), ad("a3", "https://shop.com/about")], meta: { scores: { a2: 5 } } };
  const r = await call();
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.deepEqual(state.fetched.at(-1), ["https://shop.com/products/vac"]);
  assert.equal(j.products[0].title, "Car vacuum");
  assert.equal(j.links, 1);
  assert.equal(state.writes.length, 1);
});

test("saved products are returned without a new store fetch", async () => {
  state.saved = { products: [], links: 0, savedAt: "2026-12-01T00:00:00Z", metaSavedAt: "m1" };
  const before = state.fetched.length;
  const r = await call();
  assert.equal((await r.json()).cached, true);
  assert.equal(state.fetched.length, before);
  state.saved = null;
});

test("saved products built from older Meta results are rebuilt", async () => {
  state.saved = { products: [], links: 0, savedAt: "2026-12-01T00:00:00Z", metaSavedAt: "m0" };
  const before = state.fetched.length;
  const r = await call();
  assert.equal((await r.json()).cached, false);
  assert.equal(state.fetched.length, before + 1);
  state.saved = null;
});

test("at the daily cap nothing is fetched", async () => {
  state.capped = true;
  const before = state.fetched.length;
  assert.equal((await call()).status, 429);
  assert.equal(state.fetched.length, before);
  state.capped = false;
});
