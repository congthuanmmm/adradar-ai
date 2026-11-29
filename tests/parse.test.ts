import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCount, parseFbDate, parsePublicUrl, parseTarget } from "../src/lib/parse.ts";
import { boardCsv } from "../src/lib/csv.ts";

test("parsePublicUrl accepts public pages and strips click ids", () => {
  assert.equal(parsePublicUrl("shop.com/p?fbclid=x&a=1"), "https://shop.com/p?a=1");
});

test("parsePublicUrl rejects local, private and non-http targets", () => {
  for (const u of ["localhost:3000", "http://127.0.0.1", "http://10.0.0.5", "http://172.20.1.1", "http://192.168.1.1", "http://169.254.169.254", "http://[::1]", "printer.local", "ftp://a.com", "http://u:p@a.com", "nodot"])
    assert.equal(parsePublicUrl(u), null, u);
});

test("parseTarget recognises page ids, handles, domains and keywords", () => {
  assert.deepEqual(parseTarget("https://www.facebook.com/ads/library/?view_all_page_id=123456"), { kind: "page", value: "123456", label: "Page 123456" });
  assert.equal(parseTarget("https://www.facebook.com/people/Wonder-Color/61560000000000/")?.value, "61560000000000");
  assert.deepEqual(parseTarget("https://facebook.com/gymshark"), { kind: "keyword", value: "gymshark", label: "gymshark" });
  assert.equal(parseTarget("https://www.facebook.com/people.style/")?.value, "people style");
  assert.deepEqual(parseTarget("https://www.Gymshark.com/collections"), { kind: "domain", value: "gymshark.com", label: "gymshark.com" });
  assert.equal(parseTarget("https://www.facebook.com/groups/abc"), null);
  assert.equal(parseTarget("x"), null);
  assert.equal(parseTarget("glow pajama")?.kind, "keyword");
});

test("boardCsv escapes quotes and neutralises formulas", () => {
  const csv = boardCsv([{ tags: ["a"], note: '=HYPERLINK("x")', created_at: "2026-01-01", items: { platform: "meta", data: { title: 'Say "hi", now' } } }]);
  assert.ok(csv.startsWith("\uFEFFplatform,"));
  assert.ok(csv.includes('"Say ""hi"", now"'));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
});

test("parseCount reads Facebook view counts", () => {
  assert.equal(parseCount("281K views"), 281000);
  assert.equal(parseCount(" 1.2M views"), 1200000);
  assert.equal(parseCount("14 views"), 14);
});

test("parseFbDate handles absolute and relative Facebook dates", () => {
  const now = new Date("2026-11-29T12:00:00Z");
  assert.equal(parseFbDate("Nov 21 ", now)?.toISOString().slice(0, 10), "2026-11-21");
  assert.equal(parseFbDate("Mar 6, 2025", now)?.toISOString().slice(0, 10), "2025-03-06");
  assert.equal(parseFbDate("Dec 20", now)?.toISOString().slice(0, 10), "2025-12-20");
  assert.equal(parseFbDate("about an hour ago", now)?.toISOString(), "2026-11-29T11:00:00.000Z");
  assert.equal(parseFbDate("3 days ago", now)?.toISOString().slice(0, 10), "2026-11-26");
  assert.equal(parseFbDate("nonsense", now), null);
});
