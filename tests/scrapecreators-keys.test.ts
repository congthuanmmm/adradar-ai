import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const store: Record<string, unknown> = {};
Object.assign(globalThis, { scTestStore: store });
const mocks: Record<string, string> = {
  "server-only": "export {};",
  "@/lib/spend": `
    export const getState = async (k) => globalThis.scTestStore[k] ?? null;
    export const setState = async (k, v) => { globalThis.scTestStore[k] = v; };
  `,
  "@/lib/apify": "export const runActor = async () => { throw new Error('unused'); };",
  "@/lib/site": "export const VIRAL_WINDOW_DAYS = 7;",
};
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    const mock = mocks[specifier];
    if (mock) return nextResolve(`data:text/javascript,${encodeURIComponent(mock)}`, context);
    if (specifier.startsWith("@/")) return nextResolve(new URL(`${specifier.slice(2)}.ts`, base).href, context);
    return nextResolve(specifier, context);
  },
});
const { scKeys, tiktokVideoByUrl } = await import("../src/lib/sources/tiktok.ts");
hook.deregister();

const video = { aweme_id: "1", desc: "hi", create_time: 1, statistics: { play_count: 5, digg_count: 0, comment_count: 0, share_count: 0 } };

test("keys are merged and deduplicated", () => {
  assert.deepEqual(scKeys({ SCRAPECREATORS_API_KEY: "a", SCRAPECREATORS_API_KEYS: " b ,a,, c" }), ["a", "b", "c"]);
});

test("a dry key is skipped and remembered, the next key serves the request", async () => {
  process.env.SCRAPECREATORS_API_KEY = "dry";
  process.env.SCRAPECREATORS_API_KEYS = "fresh";
  const used: string[] = [];
  globalThis.fetch = (async (_url: string, init: { headers: Record<string, string> }) => {
    const key = init.headers["x-api-key"];
    used.push(key);
    return key === "dry"
      ? new Response("{}", { status: 402 })
      : Response.json({ aweme_detail: video, credits_remaining: 99, credits_charged: 1 });
  }) as typeof fetch;

  const r = await tiktokVideoByUrl("https://www.tiktok.com/@x/video/1");
  assert.equal(r.video.externalId, "1");
  assert.deepEqual(used, ["dry", "fresh"]);
  assert.equal((store.scrapecreators as { remaining: number }).remaining, 99);

  used.length = 0;
  await tiktokVideoByUrl("https://www.tiktok.com/@x/video/1");
  assert.deepEqual(used, ["fresh"]);
});
