import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const base = new URL("../src/", import.meta.url);
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "@/lib/sources/tiktok") return nextResolve(`data:text/javascript,${encodeURIComponent("export const SC_PRICE_PER_CREDIT = 0.002; export const scFetch = async () => ({});")}`, context);
    if (specifier.startsWith("@/")) return nextResolve(new URL(`${specifier.slice(2)}.ts`, base).href, context);
    return nextResolve(specifier, context);
  },
});
const { prepComments } = await import("../src/lib/comments.ts");
hook.deregister();

test("comments are trimmed, deduplicated and sorted by likes", () => {
  const out = prepComments([
    { text: "  Does it   work on cats? ", likes: 3 },
    { text: "does it work on cats?", likes: 9 },
    { text: "x", likes: 100 },
    { text: "Love it", likes: "12" },
    { text: null, likes: 50 },
  ]);
  assert.deepEqual(out, [{ text: "Love it", likes: 12 }, { text: "Does it work on cats?", likes: 3 }]);
});

test("long comments are cut and the list is capped", () => {
  const out = prepComments(Array.from({ length: 10 }, (_, i) => ({ text: `${i}${"a".repeat(400)}`, likes: i })), 3);
  assert.equal(out.length, 3);
  assert.equal(out[0].text.length, 300);
});
