import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const hook = registerHooks({
  resolve: (s, c, next) => next(s.startsWith("@/") ? new URL(`${s.slice(2)}.ts`, base).href : s, c),
});
const { addPoint, matchProduct, snapshotOf, trackEvents } = await import("../src/lib/tracking.ts");
hook.deregister();

const product = (over: Record<string, unknown> = {}) => ({
  url: "https://shop.com/products/vac",
  title: "Car vacuum",
  price: 3999,
  currency: "USD",
  inStock: true,
  variants: [
    { id: "1", title: "Black", price: 3999, inStock: true },
    { id: "2", title: "White", price: 3999, inStock: true },
  ],
  ...over,
});
const snap = (over: Record<string, unknown> = {}) => snapshotOf(product(over), new Date("2026-12-02T08:00:00Z"));

test("the first check records a baseline alert", () => {
  const [e] = trackEvents("Car vacuum", null, snap());
  assert.equal(e.kind, "baseline");
  assert.match(e.title, /\$39\.99, 2\/2 variants in stock/);
});

test("no change, no alerts", () => {
  assert.deepEqual(trackEvents("Car vacuum", snap(), snap()), []);
});

test("sold out and restocked", () => {
  assert.deepEqual(trackEvents("V", snap(), snap({ inStock: false })).map((e) => e.kind), ["sold_out"]);
  assert.deepEqual(trackEvents("V", snap({ inStock: false }), snap()).map((e) => e.kind), ["restocked"]);
});

test("price moves report both prices and the percent change", () => {
  const [e] = trackEvents("V", snap(), snap({ price: 2999 }));
  assert.equal(e.kind, "price_drop");
  assert.equal(e.title, "V: price $39.99 → $29.99 (-25%)");
  assert.equal(trackEvents("V", snap(), snap({ price: 4999 }))[0].kind, "price_up");
});

test("missing prices or a currency switch are not price changes", () => {
  assert.deepEqual(trackEvents("V", snap(), snap({ price: 0 })), []);
  assert.deepEqual(trackEvents("V", snap(), snap({ price: 3500, currency: "EUR" })), []);
});

test("variant stock changes name the variants", () => {
  const out = snap({ variants: [{ id: "1", title: "Black", price: 1, inStock: false }, { id: "2", title: "White", price: 1, inStock: true }] });
  assert.equal(trackEvents("V", snap(), out)[0].title, "V: 1 variant sold out (Black)");
  assert.equal(trackEvents("V", out, snap())[0].title, "V: 1 variant back in stock (Black)");
});

test("a whole-product sell-out does not also list every variant", () => {
  const gone = snap({ inStock: false, variants: [{ id: "1", title: "Black", price: 1, inStock: false }, { id: "2", title: "White", price: 1, inStock: false }] });
  assert.deepEqual(trackEvents("V", snap(), gone).map((e) => e.kind), ["sold_out"]);
});

test("new variants are not reported as restocks", () => {
  const more = snap({ variants: [...product().variants, { id: "3", title: "Red", price: 1, inStock: true }] });
  assert.deepEqual(trackEvents("V", snap(), more), []);
});

test("matching prefers the tracked store and survives query strings and www", () => {
  const found = [product({ url: "https://other.com/products/vac" }), product({ url: "https://www.shop.com/products/vac?variant=1", title: "Mine" })];
  assert.equal(matchProduct("https://shop.com/products/vac", found as never)?.title, "Mine");
  assert.equal(matchProduct("https://shop.com/products/none", found as never), undefined);
  const redirected = [product({ url: "https://shop-new.com/products/vac", title: "Moved" })];
  assert.equal(matchProduct("https://shop.com/products/vac", redirected as never)?.title, "Moved");
  assert.equal(matchProduct("https://shop.com/products/vac", redirected as never, ["https://shop.com/products/vac", "https://other.com/products/vac"]), undefined);
});

test("history keeps one point per day and caps at 60 days", () => {
  let h = addPoint([], snap());
  h = addPoint(h, snap({ price: 10 }));
  assert.equal(h.length, 1);
  assert.equal(h[0].price, 10);
  const many = Array.from({ length: 70 }, (_, i) => ({ d: `2026-01-${i}`, price: 1, inStock: true, variantsIn: 1, variants: 1 }));
  assert.equal(addPoint(many, snap()).length, 60);
});

test("daily checks stay within each plan's allowance and skip lapsed accounts", async () => {
  const { dueTracks } = await import("../src/lib/tracking.ts");
  const row = (id: string, user_id: string, created_at: string, last_checked_at: string | null) => ({ id, user_id, created_at, last_checked_at });
  const rows = [
    row("p1", "paid", "2026-01-01", "2026-12-01T00:00"),
    row("p2", "paid", "2026-01-02", null),
    row("p3", "paid", "2026-01-03", null),
    row("f1", "lapsed", "2026-01-01", null),
    row("r1", "paid2", "2026-01-01", "2026-12-02T07:00"),
  ];
  const limits: Record<string, number> = { paid: 2, paid2: 10 };
  assert.deepEqual(dueTracks(rows, (u) => limits[u] ?? 0, "2026-12-02T00:00", 10), ["p2", "p1"]);
  assert.deepEqual(dueTracks(rows, (u) => limits[u] ?? 0, "2026-12-02T00:00", 1), ["p2"]);
});
