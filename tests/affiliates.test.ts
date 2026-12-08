import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

type Row = Record<string, unknown> & { amount_cents?: number; status?: string; first_paid_at?: string | null };
const db: Record<string, Row[]> = { affiliates: [], referrals: [], affiliate_commissions: [] };
Object.assign(globalThis, { affTestDb: db });

// Minimal in-memory query builder: eq / is / or(order_id.eq.X,order_id.like.X:adj:%), upsert with ignoreDuplicates, update, insert.
const supabase = `
  const db = globalThis.affTestDb;
  const q = (table) => {
    let op = "select", payload, opts;
    const f = [];
    const rows = () => db[table].filter((r) => f.every((p) => p(r)));
    const withJoin = (r) => table === "referrals" ? { ...r, affiliates: db.affiliates.find((a) => a.id === r.affiliate_id) ?? null } : r;
    const run = () => {
      if (op === "insert") { db[table].push({ ...payload }); return { data: null, error: null }; }
      if (op === "upsert") {
        const dup = db[table].some((r) => r.order_id === payload.order_id);
        if (!dup) db[table].push({ status: "pending", ...payload });
        return { data: null, error: null };
      }
      if (op === "update") { rows().forEach((r) => Object.assign(r, payload)); return { data: null, error: null }; }
      return { data: rows().map(withJoin), error: null };
    };
    const b = {
      select: () => b,
      insert: (p) => { op = "insert"; payload = p; return b; },
      upsert: (p, o) => { op = "upsert"; payload = p; opts = o; return b; },
      update: (p) => { op = "update"; payload = p; return b; },
      eq: (k, v) => { f.push((r) => r[k] === v); return b; },
      is: (k, v) => { f.push((r) => (r[k] ?? null) === v); return b; },
      or: (s) => { const id = s.match(/order_id\\.eq\\.([^,]+)/)[1]; f.push((r) => r.order_id === id || r.order_id.startsWith(id + ":adj:")); return b; },
      maybeSingle: async () => ({ data: rows().map(withJoin)[0] ?? null, error: null }),
      single: async () => ({ data: rows().map(withJoin)[0] ?? null, error: null }),
      then: (res) => res(run()),
    };
    return b;
  };
  export const supabaseAdmin = { from: q, auth: { admin: { getUserById: async (id) => ({ data: { user: { email: globalThis.affTestEmails?.[id] } } }) } } };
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
const a = await import("../src/lib/affiliates.ts");
hook.deregister();

const reset = (opts: { status?: string; firstPaidAt?: string | null } = {}) => {
  db.affiliates = [{ id: "aff", user_id: "owner", code: "jane", rate: 0.3, months: 12, status: opts.status ?? "active" }];
  db.referrals = [{ user_id: "buyer", affiliate_id: "aff", first_paid_at: opts.firstPaidAt ?? null }];
  db.affiliate_commissions = [];
  Object.assign(globalThis, { affTestEmails: { owner: "jane.owner@gmail.com" } });
};

test("codes are normalised and bad ones rejected", () => {
  assert.equal(a.normalizeCode(" Jane-1 "), "jane-1");
  assert.equal(a.normalizeCode("x"), null);
  assert.equal(a.normalizeCode("bad code!"), null);
  assert.equal(a.normalizeCode(undefined), null);
});

test("the ref cookie is read from the Cookie header", () => {
  assert.equal(a.readRefCookie(new Request("https://x.test", { headers: { cookie: "a=1; vo_ref=Jane; b=2" } })), "jane");
  assert.equal(a.readRefCookie(new Request("https://x.test")), null);
});

test("self referral is detected by account and by inbox alias", () => {
  const aff = { user_id: "owner", email: "jane.owner@gmail.com" };
  assert.equal(a.isSelfReferral("owner", "other@x.test", aff), true);
  assert.equal(a.isSelfReferral("u2", "janeowner+ref@gmail.com", aff), true);
  assert.equal(a.isSelfReferral("u2", "buyer@x.test", aff), false);
});

test("commission is 30% of the net amount, refunds exclude refunded tax", () => {
  assert.equal(a.commissionCents(5900, 0.3), 1770);
  assert.equal(a.commissionCents(0, 0.3), 0);
  assert.equal(a.refundedNet({ refunded_amount: 1180, refunded_tax_amount: 180 }), 1000);
});

test("the paid window lasts 12 months from the first commission", () => {
  assert.equal(a.withinWindow(null, "2026-12-06T00:00:00Z", 12), true);
  assert.equal(a.withinWindow("2026-01-15T00:00:00Z", "2027-01-14T00:00:00Z", 12), true);
  assert.equal(a.withinWindow("2026-01-15T00:00:00Z", "2027-01-15T00:00:00Z", 12), false);
});

test("attribution skips self referrals and never overwrites", async () => {
  reset();
  db.referrals = [];
  assert.equal(await a.attributeReferral("owner", "x@y.test", "jane"), false);
  assert.equal(await a.attributeReferral("buyer", "buyer@x.test", "nope"), false);
  assert.equal(await a.attributeReferral("buyer", "buyer@x.test", "jane"), true);
  assert.equal(db.referrals.length, 1);
});

test("a paid order earns one commission, repeats do not duplicate", async () => {
  reset();
  await a.recordCommission("buyer", { id: "o1", net_amount: 5900, currency: "usd" }, "2026-12-06T00:00:00Z");
  await a.recordCommission("buyer", { id: "o1", net_amount: 5900, currency: "usd" }, "2026-12-06T00:00:00Z");
  assert.equal(db.affiliate_commissions.length, 1);
  assert.equal(db.affiliate_commissions[0].amount_cents, 1770);
  assert.equal(db.referrals[0].first_paid_at, "2026-12-06T00:00:00Z");
});

test("no commission without a referral, after the window or for a paused affiliate", async () => {
  reset();
  await a.recordCommission("stranger", { id: "o2", net_amount: 5900 }, "2026-12-06T00:00:00Z");
  assert.equal(db.affiliate_commissions.length, 0);
  reset({ firstPaidAt: "2025-01-01T00:00:00Z" });
  await a.recordCommission("buyer", { id: "o3", net_amount: 5900 }, "2026-12-06T00:00:00Z");
  assert.equal(db.affiliate_commissions.length, 0);
  reset({ status: "paused" });
  await a.recordCommission("buyer", { id: "o4", net_amount: 5900 }, "2026-12-06T00:00:00Z");
  assert.equal(db.affiliate_commissions.length, 0);
});

test("a refund lowers a pending commission and repeats change nothing", async () => {
  reset();
  await a.recordCommission("buyer", { id: "o5", net_amount: 10000 }, "2026-12-06T00:00:00Z");
  await a.clawback({ id: "o5", refunded_amount: 5000, refunded_tax_amount: 0 });
  await a.clawback({ id: "o5", refunded_amount: 5000, refunded_tax_amount: 0 });
  assert.equal(db.affiliate_commissions[0].amount_cents, 1500);
  await a.clawback({ id: "o5", refunded_amount: 10000, refunded_tax_amount: 0 });
  assert.equal(db.affiliate_commissions[0].amount_cents, 0);
});

test("a refund after payout adds one negative adjustment", async () => {
  reset();
  await a.recordCommission("buyer", { id: "o6", net_amount: 10000 }, "2026-12-06T00:00:00Z");
  db.affiliate_commissions[0].status = "paid";
  await a.clawback({ id: "o6", refunded_amount: 10000 });
  await a.clawback({ id: "o6", refunded_amount: 10000 });
  assert.equal(db.affiliate_commissions.length, 2);
  assert.equal(db.affiliate_commissions[1].amount_cents, -3000);
  assert.equal(db.affiliate_commissions[1].status, "pending");
});
