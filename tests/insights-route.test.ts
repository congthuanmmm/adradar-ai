import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const ITEM = { yt: "00000000-0000-4000-8000-000000000001", tt: "00000000-0000-4000-8000-000000000002" };
const state = { plan: "trial", fetched: [] as string[], comments: 30, inserted: null as unknown, recent: 0 };
Object.assign(globalThis, { insightState: state, ITEM });

const db = `
  const s = () => globalThis.insightState;
  const rows = { items: [
    { id: globalThis.ITEM.yt, platform: "youtube", data: { platform: "youtube", title: "Dog collar", externalId: "a", url: "u" } },
    { id: globalThis.ITEM.tt, platform: "tiktok", data: { platform: "tiktok", title: "Dog collar", externalId: "b", url: "u" } },
  ] };
  const q = (table) => {
    let ids = null;
    const self = {
      select: () => self, eq: () => self, gte: () => self, order: () => self, limit: () => self,
      in: (_c, v) => { ids = v; return self; },
      maybeSingle: async () => ({ data: table === "profiles" ? { plan: s().plan } : null }),
      insert: (row) => { s().inserted = row; return { select: () => ({ single: async () => ({ data: { id: "ins-1" } }) }) }; },
      then: (res) => res(table === "items" ? { data: rows.items.filter((r) => ids.includes(r.id)) } : { data: [], count: s().recent }),
    };
    return self;
  };
  export const supabaseAdmin = { from: q };
`;
const mocks: Record<string, string> = {
  "lib/auth": `export const getUser = async () => ({ id: "user" }); export const isAdmin = () => false; export const json = (body, status) => Response.json(body, { status });`,
  "lib/supabase/admin": db,
  "lib/spend": `export const overDailyCap = async () => false; export const addSpend = async () => {};`,
  "lib/teams": `export const memberIds = async () => ["user"];`,
  "lib/ai/gemini": `export const analyzeAudience = async () => ({ data: { summary: "ok" }, costUsd: 0.001 });`,
  "lib/comments": `
    export const fetchComments = async (v) => { globalThis.insightState.fetched.push(v.platform); return { comments: Array.from({ length: globalThis.insightState.comments }, (_, i) => ({ text: "c" + i, likes: i })), costUsd: 0, credits: 0, units: 1 }; };
    export const prepComments = (c) => c;
  `,
};
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    const mock = mocks[path];
    return nextResolve(mock ? `data:text/javascript,${encodeURIComponent(mock)}` : new URL(`${path}.ts`, base).href, context);
  },
});
const { POST } = await import("../src/app/api/insights/route.ts");
hook.deregister();

const run = (itemIds: string[]) => {
  state.fetched = [];
  state.inserted = null;
  return POST(new Request("https://example.test/api/insights", { method: "POST", body: JSON.stringify({ itemIds }) }));
};

test("free accounts can read YouTube comments", async () => {
  state.plan = "trial";
  const r = await run([ITEM.yt]);
  assert.equal(r.status, 200);
  assert.deepEqual(state.fetched, ["youtube"]);
  assert.ok(state.inserted);
});

test("TikTok and Reels comments need a paid plan and cost nothing to refuse", async () => {
  state.plan = "trial";
  const r = await run([ITEM.yt, ITEM.tt]);
  assert.equal(r.status, 402);
  assert.equal((await r.json()).code, "PAID_ONLY");
  assert.deepEqual(state.fetched, []);
});

test("paid accounts can read TikTok comments", async () => {
  state.plan = "starter";
  const r = await run([ITEM.tt]);
  assert.equal(r.status, 200);
  assert.deepEqual(state.fetched, ["tiktok"]);
});

test("the daily limit is enforced before any comments are fetched", async () => {
  state.plan = "trial";
  state.recent = 3;
  try {
    const r = await run([ITEM.yt]);
    assert.equal(r.status, 429);
    assert.deepEqual(state.fetched, []);
  } finally {
    state.recent = 0;
  }
});

test("too few comments are refused and the failed run still counts toward the limit", async () => {
  state.plan = "trial";
  state.comments = 4;
  try {
    const r = await run([ITEM.yt]);
    assert.equal(r.status, 422);
    const row = state.inserted as { ok: boolean; comment_count: number; result: object };
    assert.equal(row.ok, false);
    assert.equal(row.comment_count, 4);
    assert.deepEqual(row.result, {});
  } finally {
    state.comments = 30;
  }
});
