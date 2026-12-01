import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const calls: Record<string, unknown>[] = [];
Object.assign(globalThis, { tiktokAdsCalls: calls });
const apify = `export const runActor = async (_actor, input) => {
  globalThis.tiktokAdsCalls.push(input);
  const ad = (id, title) => ({ id, ad_title: title, like: 1 });
  return { costUsd: 0.01, items: input.industry ? [ad("k1", "dup"), ad("i1", "Cat fountain"), ad("i2", "বাচ্চাকে খাওয়ানো")] : [ad("k1", "Keyword ad")] };
};`;
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "@/lib/apify") return nextResolve(`data:text/javascript,${encodeURIComponent(apify)}`, context);
    return nextResolve(specifier, context);
  },
});
const { searchTikTokAds } = await import("../src/lib/sources/tiktokAds.ts");
hook.deregister();

test("industry top ads follow keyword matches and are labeled", async () => {
  calls.length = 0;
  const { ads, matched } = await searchTikTokAds("cat water fountain", "US", 20, "Pets");
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].industry, ["19000000000"]);
  assert.equal(calls[1].period, "180");
  assert.deepEqual(calls[1].ad_language, ["en"]);
  assert.equal(matched, true);
  assert.deepEqual(ads.map((a) => [a.externalId, a.industry]), [["k1", undefined], ["i1", "Pets"]]);
});

test("without an industry only the keyword list is fetched", async () => {
  calls.length = 0;
  const { ads } = await searchTikTokAds("x", "VN", 20, null);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].search_query, "x");
  assert.equal(ads.length, 1);
});
