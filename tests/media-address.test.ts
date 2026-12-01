import assert from "node:assert/strict";
import test from "node:test";
import { isPublicMediaAddress } from "../src/lib/mediaAddress.ts";
import { sourceError } from "../src/lib/sourceError.ts";

test("media downloads admit only public IPv4 addresses", () => {
  assert.equal(isPublicMediaAddress("8.8.8.8"), true);
  assert.equal(isPublicMediaAddress("1.1.1.1"), true);
  for (const address of ["127.0.0.1", "10.1.2.3", "100.64.0.1", "169.254.2.4", "172.16.0.1", "192.168.0.8", "198.18.0.1", "224.0.0.1", "::1", "not an IP"]) {
    assert.equal(isPublicMediaAddress(address), false, address);
  }
});

test("quota errors show the correct source explanation", () => {
  assert.match(sourceError("YouTube quota exceeded"), /YouTube daily quota/);
  assert.doesNotMatch(sourceError("Reels monthly quota exceeded"), /YouTube/);
});
