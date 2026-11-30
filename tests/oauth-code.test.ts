import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

const code = "fixture-auth-code";
const verifier = "v".repeat(43);
const redirectUri = "https://client.example.test/callback";
const tokenState = { issued: 0 };
const row: Record<string, string | null> = {
  code_hash: createHash("sha256").update(code).digest("hex"),
  client_id: "fixture-client",
  user_id: "fixture-user",
  redirect_uri: redirectUri,
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  expires_at: "2099-01-01T00:00:00Z",
  used_at: null,
};

const db = {
  from(table: string) {
    assert.ok(table === "oauth_tokens" || table === "oauth_codes");
    return {
      insert() { tokenState.issued++; return Promise.resolve({ error: null }); },
      update(values: Record<string, string>) {
        let matches = true;
        return {
          eq(key: string, value: string) { matches &&= row[key] === value; return this; },
          is(key: string, value: null) { matches &&= row[key] === value; return this; },
          gt(key: string, value: string) { matches &&= String(row[key]) > value; return this; },
          select() { return this; },
          async maybeSingle() {
            if (!matches) return { data: null };
            Object.assign(row, values);
            return { data: row };
          },
        };
      },
    };
  },
};
Object.assign(globalThis, { oauthTestDb: db });
const modules: Record<string, string> = {
  "server-only": "",
  "@/lib/supabase/admin": "export const supabaseAdmin = globalThis.oauthTestDb;",
  "@/lib/site": `export const SITE_URL = "https://example.test";`,
};
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(specifier in modules ? `data:text/javascript,${encodeURIComponent(modules[specifier])}` : specifier, context);
  },
});
const { exchangeCode } = await import("../src/lib/oauth.ts");
hook.deregister();

test("OAuth code is consumed only for its validated request and only once", async () => {
  const request = { code, verifier, clientId: "fixture-client", redirectUri };
  assert.equal(await exchangeCode({ ...request, verifier: "z".repeat(43) }), null);
  assert.equal(row.used_at, null);
  assert.equal((await exchangeCode(request))?.token_type, "Bearer");
  assert.equal(await exchangeCode(request), null);
  assert.equal(tokenState.issued, 1);
});
