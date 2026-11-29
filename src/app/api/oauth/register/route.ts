import { CORS, oauthError, oauthJson, registerClient, validRedirect } from "@/lib/oauth";

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { client_name?: string; redirect_uris?: unknown } | null;
  const uris = Array.isArray(body?.redirect_uris) ? body.redirect_uris.filter((u): u is string => typeof u === "string") : [];
  if (!uris.length || uris.length > 10 || !uris.every(validRedirect)) return oauthError("invalid_redirect_uri", "redirect_uris must be 1-10 https URLs");
  const name = typeof body?.client_name === "string" ? body.client_name : "MCP client";
  const client_id = await registerClient(name, uris);
  return oauthJson({
    client_id, client_name: name, redirect_uris: uris, client_id_issued_at: Math.floor(Date.now() / 1000),
    grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none",
  }, 201);
}
