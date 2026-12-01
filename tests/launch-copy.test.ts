import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const STALE = [/waitlist/i, /launching soon/i, /not yet open for purchase/i, /when paid plans launch/i];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|json|md)$/.test(f) ? [p] : [];
  });
}

test("public copy does not say paid plans are unavailable", () => {
  const hits = [...files("content"), ...files("src/app"), ...files("src/lib")].flatMap((f) => {
    const s = readFileSync(f, "utf8");
    return STALE.filter((r) => r.test(s)).map((r) => `${f}: ${r}`);
  });
  assert.deepEqual(hits, []);
});
