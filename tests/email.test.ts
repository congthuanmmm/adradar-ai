import assert from "node:assert/strict";
import test from "node:test";
import { canonicalEmail, isDisposableEmail } from "../src/lib/email.ts";

test("Gmail dots and +tags map to one inbox", () => {
  assert.equal(canonicalEmail("J.Doe+trial3@GoogleMail.com"), "jdoe@gmail.com");
  assert.equal(canonicalEmail("jdoe@gmail.com"), "jdoe@gmail.com");
});

test("other domains keep dots but drop +tags", () => {
  assert.equal(canonicalEmail("jane.doe+x@acme.io"), "jane.doe@acme.io");
});

test("temporary inboxes are rejected, real providers are not", () => {
  assert.equal(isDisposableEmail("someone@mailinator.com"), true);
  assert.equal(isDisposableEmail("someone@gmail.com"), false);
  assert.equal(isDisposableEmail("someone@acme.io"), false);
});
