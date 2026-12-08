import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

process.env.POLAR_WEBHOOK_SECRET = "polar_whs_test";
process.env.AFFITOR_API_KEY = "affitor_test_key";

const db = { orders: new Set<string>(["order-1"]), profile: { id: "user-1", polar_subscription_id: null as string | null } };
Object.assign(globalThis, { affitorTestDb: db });
const supabase = `
  const db = globalThis.affitorTestDb;
  const q = (table) => {
    let id;
    const b = {
      select: () => b,
      update: () => b,
      eq: (_k, v) => { id = v; return b; },
      maybeSingle: async () => table === "billing_orders" ? { data: db.orders.has(id) ? { order_id: id } : null, error: null } : { data: db.profile, error: null },
      then: (res) => res({ error: null }),
    };
    return b;
  };
  export const supabaseAdmin = { from: q, rpc: async () => ({ error: null }) };
`;
const base = new URL("../src/", import.meta.url);
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    if (path === "lib/supabase/admin") return nextResolve(`data:text/javascript,${encodeURIComponent(supabase)}`, context);
    return nextResolve(new URL(`${path}.ts`, base).href, context);
  },
});
const affitor = await import("../src/lib/affitor.ts");
const { POST } = await import("../src/app/api/billing/webhook/route.ts");
hook.deregister();

type Call = { url: string; body: Record<string, unknown>; auth: string | null };
const calls: Call[] = [];
let reply: { status: number } | "network" = { status: 200 };
globalThis.fetch = (async (url: string, init: RequestInit) => {
  if (!String(url).startsWith("https://api.affitor.com/")) throw new Error(`unexpected fetch ${url}`);
  calls.push({ url: String(url), body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get("authorization") });
  if (reply === "network") throw new Error("down");
  return new Response("{}", { status: reply.status });
}) as typeof fetch;

const order = {
  id: "order-1", product_id: "17912879-cab0-452a-ac22-dc27646e36d4", subscription_id: "sub-1", billing_reason: "subscription_create",
  total_amount: 3190, tax_amount: 290, currency: "usd", created_at: "2026-12-06T00:00:00Z",
  customer: { id: "cus-1", external_id: "user-1" }, metadata: { user_id: "user-1", affitor_click_id: "click-9" },
};
const send = async (type: string, data: unknown) => {
  const body = JSON.stringify({ type, data, timestamp: new Date().toISOString() });
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", Buffer.from(process.env.POLAR_WEBHOOK_SECRET!, "utf8")).update(`msg.${ts}.${body}`).digest("base64");
  return POST(new Request("https://x.test/api/billing/webhook", { method: "POST", body, headers: { "webhook-id": "msg", "webhook-timestamp": String(ts), "webhook-signature": `v1,${sig}` } }));
};
const reset = () => { calls.length = 0; reply = { status: 200 }; };

test("the click id is read from the cookie header", () => {
  assert.equal(affitor.readClickId(new Request("https://x.test", { headers: { cookie: "a=1; affitor_click_id=cust_42_123; b=2" } })), "cust_42_123");
  assert.equal(affitor.readClickId(new Request("https://x.test")), undefined);
});

test("a lead needs a click id", async () => {
  reset();
  await affitor.trackLead("u1", "a@b.test", undefined);
  assert.equal(calls.length, 0);
  await affitor.trackLead("u1", "a@b.test", "click-1");
  assert.deepEqual(calls[0].body, { click_id: "click-1", customer_key: "u1", email: "a@b.test" });
  assert.equal(calls[0].auth, "Bearer affitor_test_key");
  assert.ok(calls[0].url.endsWith("/track/lead"));
});

test("a paid order is reported with tax split out", async () => {
  reset();
  const r = await send("order.paid", order);
  assert.equal(r.status, 202);
  assert.equal(calls.length, 1);
  const b = calls[0].body;
  assert.equal(b.transaction_id, "order-1");
  assert.equal(b.customer_key, "user-1");
  assert.equal(b.click_id, "click-9");
  assert.equal(b.amount_cents, 3190);
  assert.equal(b.tax_cents, 290);
  assert.equal(b.currency, "USD");
  assert.equal(b.sale_type, "subscription");
  assert.equal(b.is_recurring, false);
  assert.equal(b.provider, "polar");
});

test("a renewal is marked recurring", async () => {
  reset();
  await send("order.paid", { ...order, id: "order-2", billing_reason: "subscription_cycle" });
  assert.equal(calls[0].body.is_recurring, true);
});

test("an order that was not referred (4xx) or already known (409) does not fail the webhook", async () => {
  for (const status of [400, 404, 409]) {
    reset();
    reply = { status };
    assert.equal((await send("order.paid", order)).status, 202, String(status));
  }
});

test("a server error or outage makes the webhook fail so Polar retries", async () => {
  reset();
  reply = { status: 503 };
  assert.equal((await send("order.paid", order)).status, 500);
  reply = "network";
  assert.equal((await send("order.paid", order)).status, 500);
});

test("a succeeded refund of a known order is reported once with its own amount", async () => {
  reset();
  const refund = { id: "re-1", status: "succeeded", order_id: "order-1", amount: 1000, tax_amount: 90 };
  assert.equal((await send("refund.created", refund)).status, 202);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, { transaction_id: "order-1", refund_amount_cents: 1090, refund_id: "re-1", reason: "refund" });
  assert.ok(calls[0].url.endsWith("/track/refund"));
});

test("pending refunds and refunds of orders we never recorded are ignored", async () => {
  reset();
  await send("refund.created", { id: "re-2", status: "pending", order_id: "order-1", amount: 1000 });
  await send("refund.updated", { id: "re-3", status: "succeeded", order_id: "someone-elses-order", amount: 1000 });
  assert.equal(calls.length, 0);
});

test("a refund outage makes the webhook fail so Polar retries", async () => {
  reset();
  reply = { status: 500 };
  assert.equal((await send("refund.updated", { id: "re-4", status: "succeeded", order_id: "order-1", amount: 500 })).status, 500);
});

test("free orders and orders for other products are not reported", async () => {
  reset();
  await send("order.paid", { ...order, total_amount: 0 });
  await send("order.paid", { ...order, product_id: "not-ours" });
  assert.equal(calls.length, 0);
});
