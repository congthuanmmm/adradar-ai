import { CORS, exchangeCode, oauthError, oauthJson, refreshTokens } from "@/lib/oauth";

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });

export async function POST(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  const raw = type.includes("application/json") ? await req.json().catch(() => ({})) : Object.fromEntries(new URLSearchParams(await req.text()));
  const p = raw as Record<string, string | undefined>;
  let clientId = p.client_id ?? "";
  const basic = req.headers.get("authorization")?.match(/^Basic\s+(.+)$/i);
  if (!clientId && basic) clientId = Buffer.from(basic[1], "base64").toString().split(":")[0] ?? "";
  if (!clientId) return oauthError("invalid_client", "client_id is required", 401);
  if (p.grant_type === "authorization_code") {
    if (!p.code || !p.redirect_uri || !p.code_verifier) return oauthError("invalid_request", "code, redirect_uri and code_verifier are required");
    const t = await exchangeCode({ code: p.code, clientId, redirectUri: p.redirect_uri, verifier: p.code_verifier });
    return t ? oauthJson(t) : oauthError("invalid_grant", "Authorization code is invalid, expired or already used");
  }
  if (p.grant_type === "refresh_token") {
    if (!p.refresh_token) return oauthError("invalid_request", "refresh_token is required");
    const t = await refreshTokens(p.refresh_token, clientId);
    return t ? oauthJson(t) : oauthError("invalid_grant", "Refresh token is invalid or expired");
  }
  return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token");
}
