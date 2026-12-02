import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const state = { plan: "trial", count: 0, inserted: [] as unknown[], updates: [] as unknown[], alerts: [] as unknown[], fetched: [] as string[][], insertError: null as unknown, capped: false };
Object.assign(globalThis, { tracksTestState: state });

// Chainable query mock: every builder method returns itself; awaiting resolves per table and operation.
const supabase = `
  const S = globalThis.tracksTestState;
  const q = (table) => {
    let op = "select", payload;
    const b = {
      select: (_c, o) => { if (o?.head) op = "count"; return b; },
      insert: (p) => { op = "insert"; payload = p; return b; },
      update: (p) => { op = "update"; payload = p; return b; },
      delete: () => { op = "delete"; return b; },
      eq: () => b, is: () => b, in: () => b, or: () => b, order: () => b, limit: () => b,
      maybeSingle: async () => ({ data: { plan: S.plan } }),
      single: async () => {
        if (S.insertError) return { data: null, error: S.insertError };
        S.inserted.push(payload);
        return { data: { id: "t1", user_id: "user", url: payload.url, title: payload.title, last_snapshot: null, history: [] } };
      },
      then: (res) => {
        if (op === "count") return res({ count: S.count });
        if (op === "insert" && table === "product_alerts") S.alerts.push(...payload);
        if (op === "update") S.updates.push(payload);
        return res({ data: [] });
      },
    };
    return b;
  };
  export const supabaseAdmin = { from: q };
`;
const mocks: Record<string, string> = {
  "lib/auth": `export const getUser = async () => ({ id: "user", email: "u@example.test" }); export const isAdmin = () => false; export const json = (body, status) => Response.json(body, { status });`,
  "lib/supabase/admin": supabase,
  "lib/spend": `export const overDailyCap = async () => globalThis.tracksTestState.capped; export const addSpend = async () => {};`,
  "lib/sources/shopify": `export const fetchShopifyProducts = async (urls) => { globalThis.tracksTestState.fetched.push(urls); return { costUsd: 0.001, products: [{ url: "https://www.shop.com/products/vac", title: "Car vacuum", image: "https://cdn/x.jpg", price: 2999, currency: "USD", inStock: true, variants: [{ id: "1", title: "Black", price: 2999, inStock: false }] }] }; };`,
};
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "next/server") return nextResolve(`data:text/javascript,${encodeURIComponent("export const after = (fn) => fn();")}`, context);
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    const mock = mocks[path];
    return nextResolve(mock ? `data:text/javascript,${encodeURIComponent(mock)}` : new URL(`${path}.ts`, base).href, context);
  },
});
const { POST } = await import("../src/app/api/tracks/route.ts");
const { checkTracks } = await import("../src/lib/tracker.ts");
hook.deregister();

const post = (body: unknown) => POST(new Request("https://example.test/api/tracks", { method: "POST", body: JSON.stringify(body) }));

test("free plans cannot track products", async () => {
  state.plan = "trial";
  const r = await post({ url: "https://shop.com/products/vac" });
  assert.equal(r.status, 402);
  assert.equal((await r.json()).code, "PAID_ONLY");
  assert.equal(state.inserted.length, 0);
});

test("only store product links are accepted", async () => {
  state.plan = "starter";
  assert.equal((await post({ url: "https://shop.com/collections/all" })).status, 400);
});

test("each plan has a tracking limit", async () => {
  state.plan = "starter";
  state.count = 10;
  const r = await post({ url: "https://shop.com/products/vac" });
  assert.equal((await r.json()).code, "LIMIT");
  state.count = 0;
});

test("tracking stores the normalized link and runs the first check", async () => {
  state.plan = "pro";
  const r = await post({ url: "https://www.Shop.com/products/vac?variant=9", title: "Car vacuum", image: "javascript:alert(1)" });
  assert.equal(r.status, 200);
  assert.deepEqual(state.inserted.at(-1), { user_id: "user", url: "https://www.shop.com/products/vac", domain: "shop.com", title: "Car vacuum", image: null });
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(state.fetched.at(-1), ["https://www.shop.com/products/vac"]);
  assert.equal((state.alerts.at(-1) as { kind: string }).kind, "baseline");
});

test("duplicates get a clear message", async () => {
  state.insertError = { code: "23505" };
  assert.equal((await (await post({ url: "https://shop.com/products/vac" })).json()).error, "Already tracking this product");
  state.insertError = null;
});

test("daily checks raise change alerts and keep the last snapshot when a page fails to load", async () => {
  state.alerts = [];
  state.updates = [];
  const prev = { price: 3999, currency: "USD", inStock: true, variants: [{ id: "1", title: "Black", inStock: true }], checkedAt: "2026-12-01T08:00:00Z" };
  const r = await checkTracks([
    { id: "a", user_id: "u", url: "https://shop.com/products/vac", title: "Car vacuum", last_snapshot: prev, history: [] },
    { id: "b", user_id: "u", url: "https://gone.com/products/x", title: "Gone", last_snapshot: prev, history: [] },
  ]);
  assert.deepEqual([r.checked, r.missing], [1, 1]);
  assert.deepEqual(state.alerts.map((a) => (a as { kind: string }).kind), ["price_drop", "variants_sold_out"]);
  assert.equal(state.updates.length, 1);
});

test("links without https:// work, relative paths do not", async () => {
  state.plan = "pro";
  assert.equal((await post({ url: "www.shop.com/products/mug" })).status, 200);
  assert.equal((state.inserted.at(-1) as { url: string }).url, "https://www.shop.com/products/mug");
  assert.equal((await post({ url: "/collections/all/products/mug" })).status, 400);
  assert.equal((await post({ url: "bücher.de/products/mug" })).status, 200);
  assert.equal((state.inserted.at(-1) as { url: string }).url, "https://xn--bcher-kva.de/products/mug");
});
