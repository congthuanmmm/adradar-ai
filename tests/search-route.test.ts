import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const state = {
  capped: false,
  calls: [] as string[],
  saved: false,
  emptyFreshCache: false,
  score: async () => new Map<string, number>(),
  capAfterExpansion: false,
  extra: "",
  youtubePrimary: false,
  youtubeRelated: false,
  writes: [] as string[],
  noCredits: false,
  savedFacebook: false,
  plan: "trial",
};
Object.assign(globalThis, { searchTestState: state });

const mocks: Record<string, string> = {
  "lib/auth": `export const getUser = async () => ({ id: "user", email: "u@example.test" }); export const isAdmin = () => false; export const json = (body, status) => Response.json(body, { status });`,
  "lib/supabase/admin": `export const supabaseAdmin = { rpc: async (name) => { const s = globalThis.searchTestState; s.calls.push(name); return { data: name === "consume_credit" && s.noCredits ? null : 2 }; }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { plan: globalThis.searchTestState.plan } }) }) }), insert: (row) => { globalThis.searchTestState.inserted = row; return { select: () => ({ single: async () => ({ data: { id: "search-1" } }) }) }; } }) };`,
  "lib/spend": `
    export const overDailyCap = async () => globalThis.searchTestState.capped;
    export const addSpend = async () => {};
    export const logProviderError = async () => {};
    export const fallbackGuard = async () => ({ tripped: true });
  `,
  "lib/store": `
    export const readCache = async (p, _q, _c, stale) => {
      const s = globalThis.searchTestState;
      if (stale && p === "facebook" && s.savedFacebook) return { items: [{ id: "saved-fb" }], savedAt: "2026-01-02T00:00:00Z" };
      if (stale && p === "meta" && s.saved) return { items: [{ id: "saved" }], savedAt: "2026-01-01T00:00:00Z" };
      if (!stale && p === "youtube" && s.emptyFreshCache) return { items: [] };
      return null;
    };
    export const upsertItems = async (_p, items) => items.map((item) => ({ id: "live", kind: "ad", data: item }));
    export const writeCache = async (p) => { globalThis.searchTestState.writes.push(p); };
  `,
  "lib/sources/meta": `
    export const META_BUDGET_MS = 25;
    export const searchMetaAds = async () => {
      globalThis.searchTestState.calls.push("meta");
      return { ads: [{ title: "Live ad" }], costUsd: 0 };
    };
  `,
  "lib/sources/youtube": `export const searchYouTubeShorts = async (q) => {
    const s = globalThis.searchTestState;
    if (q === s.extra ? !s.youtubeRelated : !s.youtubePrimary) throw new Error("Offline fixture");
    return { videos: [], units: 100 };
  };`,
  "lib/sources/tiktok": `export const searchTikTok = async () => { throw new Error("Offline fixture"); };`,
  "lib/sources/reels": `export const searchReels = async () => { throw new Error("Offline fixture"); };`,
  "lib/sources/facebook": `export const searchFacebookVideos = async () => { globalThis.searchTestState.calls.push("facebook"); throw new Error("Offline fixture"); };`,
  "lib/sources/tiktokAds": `export const searchTikTokAds = async () => { throw new Error("Offline fixture"); }; export const TIKTOK_INDUSTRY_NAMES = [];`,
  "lib/ai/gemini": `
    export const expandKeywords = async () => {
      if (globalThis.searchTestState.capAfterExpansion) globalThis.searchTestState.capped = true;
      return globalThis.searchTestState.extra ? [globalThis.searchTestState.extra] : [];
    };
    export const scoreRelevance = () => globalThis.searchTestState.score();
    export const pickIndustry = async () => null;
  `,
  "lib/site": `export const COUNTRIES = [{ code: "US" }];`,
  "lib/scaling": `export const viewsPerDay = () => 0;`,
};

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    const path = specifier.slice(2);
    const mock = mocks[path];
    return nextResolve(mock ? `data:text/javascript,${encodeURIComponent(mock)}` : new URL(`${path}.ts`, base).href, context);
  },
});
const { POST } = await import("../src/app/api/search/route.ts");
hook.deregister();

async function search() {
  state.calls.length = 0;
  state.writes.length = 0;
  return POST(new Request("https://example.test/api/search", { method: "POST", body: JSON.stringify({ query: "dog collar" }) }));
}

test("at the daily cap, return saved results without charging or calling providers", async () => {
  state.capped = true;
  state.saved = true;
  const r = await search();
  assert.equal(r.status, 200);
  const stream = await r.text();
  assert.match(stream, /"id":"saved"/);
  assert.match(stream, /"stale":"2026-01-01T00:00:00Z"/);
  assert.match(stream, /"refunded":false/);
  assert.deepEqual(state.calls, []);
});

test("at the daily cap with nothing saved, retain the documented 429", async () => {
  state.capped = true;
  state.saved = false;
  assert.equal((await search()).status, 429);
  assert.deepEqual(state.calls, []);
});

test("one empty fresh cache entry does not hide the budget limit for missing sources", async () => {
  state.capped = true;
  state.saved = false;
  state.emptyFreshCache = true;
  try {
    assert.equal((await search()).status, 429);
    assert.deepEqual(state.calls, []);
  } finally {
    state.emptyFreshCache = false;
  }
});

test("slow relevance scoring does not overwrite or refund delivered live results", async () => {
  state.capped = false;
  state.saved = true;
  state.score = () => new Promise(() => {});
  const r = await search();
  const stream = await r.text();
  assert.match(stream, /"id":"live"/);
  assert.doesNotMatch(stream, /"id":"saved"/);
  assert.match(stream, /"refunded":false/);
  assert.deepEqual(state.calls, ["consume_credit", "meta"]);
});

test("refund the held credit if the budget is reached while preparing the search", async () => {
  state.capped = false;
  state.saved = true;
  state.capAfterExpansion = true;
  const stream = await (await search()).text();
  assert.match(stream, /"id":"saved"/);
  assert.match(stream, /"refunded":true/);
  assert.deepEqual(state.calls, ["consume_credit", "refund_credit"]);
});

test("a related YouTube query alone cannot populate the cache for a failed primary query", async () => {
  state.capped = false;
  state.capAfterExpansion = false;
  state.score = async () => new Map();
  state.extra = "dog accessories";
  state.youtubeRelated = true;
  const stream = await (await search()).text();
  assert.match(stream, /event: error\ndata: {"platform":"youtube"/);
  assert.ok(!state.writes.includes("youtube"));
});

test("an optional YouTube query failure does not discard a successful primary query", async () => {
  state.youtubeRelated = false;
  state.youtubePrimary = true;
  const stream = await (await search()).text();
  assert.match(stream, /event: items\ndata: {"platform":"youtube"/);
  assert.ok(state.writes.includes("youtube"));
});

function reset() {
  Object.assign(state, { capped: false, saved: false, emptyFreshCache: false, capAfterExpansion: false, extra: "", youtubePrimary: false, youtubeRelated: false, noCredits: false, savedFacebook: false, plan: "trial" });
  state.score = async () => new Map<string, number>();
}

test("out of credits, saved results are served without calling providers", async () => {
  reset();
  state.noCredits = true;
  state.saved = true;
  const r = await search();
  assert.equal(r.status, 200);
  const stream = await r.text();
  assert.match(stream, /"id":"saved"/);
  assert.match(stream, /"notice":"out of fresh searches"/);
  assert.deepEqual(state.calls, ["consume_credit"]);
  assert.deepEqual(state.writes, []);
});

test("out of credits with nothing saved returns NO_CREDITS", async () => {
  reset();
  state.noCredits = true;
  const r = await search();
  assert.equal(r.status, 402);
  assert.equal((await r.json()).code, "NO_CREDITS");
});

test("free plans skip live Facebook search but saved Facebook results still show", async () => {
  reset();
  state.savedFacebook = true;
  const stream = await (await search()).text();
  assert.ok(!state.calls.includes("facebook"));
  assert.match(stream, /"platform":"facebook","items":\[\{"id":"saved-fb"\}\],"cached":true,"paidOnly":true/);
});

test("paid plans search Facebook live", async () => {
  reset();
  state.plan = "starter";
  const stream = await (await search()).text();
  assert.ok(state.calls.includes("facebook"));
  assert.doesNotMatch(stream, /paidOnly/);
});

test("out of credits, saved Facebook results alone are still served", async () => {
  reset();
  state.noCredits = true;
  state.savedFacebook = true;
  const r = await search();
  assert.equal(r.status, 200);
  assert.match(await r.text(), /"id":"saved-fb"/);
});

test("each search keeps a snapshot of the results it showed for the library", async () => {
  reset();
  state.savedFacebook = true;
  const stream = await (await search()).text();
  assert.match(stream, /"searchId":"search-1"/);
  const row = (state as unknown as { inserted: { results: Record<string, { ids: string[] }> } }).inserted;
  assert.deepEqual(row.results.facebook.ids, ["saved-fb"]);
});
