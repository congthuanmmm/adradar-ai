import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

const annualProducts = {
  starter: "test-yearly-starter",
  pro: "test-yearly-pro",
  agency: "test-yearly-agency",
};
process.env.POLAR_STARTER_YEARLY_PRODUCT_ID = annualProducts.starter;
process.env.POLAR_PRO_YEARLY_PRODUCT_ID = annualProducts.pro;
process.env.POLAR_AGENCY_YEARLY_PRODUCT_ID = annualProducts.agency;

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    return nextResolve(specifier, context);
  },
});
const { verifyWebhook, planForProduct, billingProduct, yearlyAvailable, isPlanKey, PLANS } = await import("../src/lib/billing.ts");
hook.deregister();

const secret = "polar_whs_test";
const sign = (id: string, ts: number, body: string, key = secret) =>
  `v1,${createHmac("sha256", Buffer.from(key, "utf8")).update(`${id}.${ts}.${body}`).digest("base64")}`;
const headers = (sig: string, ts: number) => new Headers({ "webhook-id": "msg_1", "webhook-timestamp": String(ts), "webhook-signature": sig });

test("valid Standard Webhooks signature passes", () => {
  const ts = Math.floor(Date.now() / 1000);
  const body = '{"type":"order.paid"}';
  assert.equal(verifyWebhook(body, headers(`v1,bogus ${sign("msg_1", ts, body)}`, ts), secret), true);
});

test("tampered body, wrong secret and stale timestamp fail", () => {
  const ts = Math.floor(Date.now() / 1000);
  const body = '{"type":"order.paid"}';
  assert.equal(verifyWebhook(body + " ", headers(sign("msg_1", ts, body), ts), secret), false);
  assert.equal(verifyWebhook(body, headers(sign("msg_1", ts, body, "other"), ts), secret), false);
  assert.equal(verifyWebhook(body, headers(sign("msg_1", ts - 600, body), ts - 600), secret), false);
  assert.equal(verifyWebhook(body, headers(sign("msg_1", ts, body), ts), ""), false);
});

test("only ViralOwl products map to plans", () => {
  assert.deepEqual(planForProduct(PLANS.pro.product), { plan: "pro", interval: "month" });
  assert.equal(planForProduct("a8beee60-9345-457e-86fe-8481be31f81d"), null);
  assert.equal(isPlanKey("agency"), true);
  assert.equal(isPlanKey("toString"), false);
});

test("yearly checkout and webhooks identify the same tier and interval", () => {
  assert.equal(yearlyAvailable(), true);
  assert.equal(billingProduct("pro", "month"), PLANS.pro.product);
  assert.equal(billingProduct("pro", "year"), annualProducts.pro);
  assert.deepEqual(planForProduct(annualProducts.pro), { plan: "pro", interval: "year" });
});

test("whsec_ secrets also verify with the decoded Standard Webhooks key", () => {
  const ts = Math.floor(Date.now() / 1000);
  const body = '{"type":"order.paid"}';
  const raw = Buffer.from("0123456789abcdef0123456789abcdef");
  const whsec = `whsec_${raw.toString("base64")}`;
  const sig = `v1,${createHmac("sha256", raw).update(`msg_1.${ts}.${body}`).digest("base64")}`;
  assert.equal(verifyWebhook(body, headers(sig, ts), whsec), true);
  assert.equal(verifyWebhook(body, headers(sign("msg_1", ts, body, whsec), ts), whsec), true);
});
