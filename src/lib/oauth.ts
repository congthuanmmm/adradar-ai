import "server-only";
import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/site";

// Issuer follows the host the request came in on, so production, previews and custom domains all advertise themselves.
export function originOf(req: Request) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return SITE_URL.replace(/\/$/, "");
  const proto = req.headers.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https");
  return `${proto.split(",")[0]}://${host.split(",")[0]}`;
}
/** voa_ access tokens; adro_ tokens issued before the rename stay valid until they expire. */
export const isOAuthToken = (t: string) => t.startsWith("voa_") || t.startsWith("adro_");
// Internal grant identifier, never shown to users; existing connector grants depend on it, so it keeps its pre-rename value.
export const SCOPE = "adradar";
const ACCESS_TTL = 7 * 864e5;
const REFRESH_TTL = 90 * 864e5;
const CODE_TTL = 5 * 6e4;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const rand = (p: string) => `${p}${randomBytes(32).toString("base64url")}`;

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, mcp-protocol-version, mcp-session-id",
  "Access-Control-Expose-Headers": "WWW-Authenticate, mcp-session-id",
};

export const oauthJson = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });

export const oauthError = (error: string, description: string, status = 400) =>
  oauthJson({ error, error_description: description }, status);

export function authServerMetadata(issuer: string) {
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/api/oauth/token`,
    registration_endpoint: `${issuer}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [SCOPE],
  };
}

export function protectedResourceMetadata(issuer: string) {
  return {
    resource: `${issuer}/api/mcp`,
    authorization_servers: [issuer],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "ViralOwl",
  };
}

export function validRedirect(u: string) {
  try {
    const url = new URL(u);
    if (url.hash) return false;
    return url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname));
  } catch {
    return false;
  }
}

export async function registerClient(name: string, redirectUris: string[]) {
  const client_id = rand("voc_");
  const { error } = await supabaseAdmin.from("oauth_clients").insert({ client_id, client_name: name.slice(0, 100) || "MCP client", redirect_uris: redirectUris });
  if (error) throw error;
  return client_id;
}

export async function getClient(clientId: string) {
  if (!clientId) return null;
  const { data } = await supabaseAdmin.from("oauth_clients").select("client_id, client_name, redirect_uris").eq("client_id", clientId).maybeSingle();
  return data as { client_id: string; client_name: string; redirect_uris: string[] } | null;
}

export async function createCode(p: { clientId: string; userId: string; redirectUri: string; codeChallenge: string; scope?: string }) {
  const code = rand("");
  const { error } = await supabaseAdmin.from("oauth_codes").insert({
    code_hash: sha(code), client_id: p.clientId, user_id: p.userId, redirect_uri: p.redirectUri,
    code_challenge: p.codeChallenge, scope: p.scope ?? SCOPE, expires_at: new Date(Date.now() + CODE_TTL).toISOString(),
  });
  if (error) throw error;
  return code;
}

async function issueTokens(userId: string, clientId: string) {
  const access = rand("voa_");
  const refresh = rand("vor_");
  const now = Date.now();
  const { error } = await supabaseAdmin.from("oauth_tokens").insert({
    user_id: userId, client_id: clientId, access_hash: sha(access), refresh_hash: sha(refresh),
    access_expires_at: new Date(now + ACCESS_TTL).toISOString(), refresh_expires_at: new Date(now + REFRESH_TTL).toISOString(),
  });
  if (error) throw error;
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL / 1000, refresh_token: refresh, scope: SCOPE };
}

export async function exchangeCode(p: { code: string; clientId: string; redirectUri: string; verifier: string }) {
  const { data } = await supabaseAdmin.from("oauth_codes").update({ used_at: new Date().toISOString() })
    .eq("code_hash", sha(p.code)).is("used_at", null).select("client_id, user_id, redirect_uri, code_challenge, expires_at").maybeSingle();
  if (!data) return null;
  const challenge = createHash("sha256").update(p.verifier).digest("base64url");
  if (data.client_id !== p.clientId || data.redirect_uri !== p.redirectUri || data.code_challenge !== challenge || new Date(data.expires_at).getTime() < Date.now()) return null;
  return issueTokens(data.user_id, data.client_id);
}

export async function refreshTokens(refresh: string, clientId: string) {
  const { data } = await supabaseAdmin.from("oauth_tokens").select("id, user_id, client_id, refresh_expires_at")
    .eq("refresh_hash", sha(refresh)).is("revoked_at", null).maybeSingle();
  if (!data || data.client_id !== clientId || new Date(data.refresh_expires_at).getTime() < Date.now()) return null;
  // Issue first, then revoke the old row only if still active: a Disconnect that lands in between revokes both.
  const tokens = await issueTokens(data.user_id, data.client_id);
  const now = new Date().toISOString();
  const { data: old } = await supabaseAdmin.from("oauth_tokens").update({ revoked_at: now }).eq("id", data.id).is("revoked_at", null).select("id").maybeSingle();
  if (!old) {
    await supabaseAdmin.from("oauth_tokens").update({ revoked_at: now }).eq("refresh_hash", sha(tokens.refresh_token));
    return null;
  }
  return tokens;
}

export async function oauthUser(token: string): Promise<{ id: string; email?: string } | null> {
  if (!isOAuthToken(token)) return null;
  const { data } = await supabaseAdmin.from("oauth_tokens").select("id, user_id, access_expires_at").eq("access_hash", sha(token)).is("revoked_at", null).maybeSingle();
  if (!data || new Date(data.access_expires_at).getTime() < Date.now()) return null;
  await supabaseAdmin.from("oauth_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(data.user_id);
  return { id: data.user_id, email: u.user?.email ?? undefined };
}
