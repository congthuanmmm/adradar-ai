import { getUser, json } from "@/lib/auth";
import { createCode, getClient } from "@/lib/oauth";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const c = await getClient(u.searchParams.get("client_id") ?? "");
  const redirect = u.searchParams.get("redirect_uri") ?? "";
  if (!c || !c.redirect_uris.includes(redirect)) return json({ error: "Unknown app or redirect URL" }, 400);
  return json({ name: c.client_name, host: new URL(redirect).host });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  const b = (await req.json().catch(() => ({}))) as Record<string, string | undefined>;
  const c = await getClient(b.client_id ?? "");
  if (!c || !b.redirect_uri || !c.redirect_uris.includes(b.redirect_uri)) return json({ error: "Unknown app or redirect URL" }, 400);
  const back = new URL(b.redirect_uri);
  if (b.state) back.searchParams.set("state", b.state);
  if (b.decision !== "allow") {
    back.searchParams.set("error", "access_denied");
    return json({ redirect: back.toString() });
  }
  if (b.response_type !== "code" || b.code_challenge_method !== "S256" || typeof b.code_challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(b.code_challenge))
    return json({ error: "This app must use PKCE (S256)" }, 400);
  const code = await createCode({ clientId: c.client_id, userId: user.id, redirectUri: b.redirect_uri, codeChallenge: b.code_challenge, scope: b.scope });
  back.searchParams.set("code", code);
  return json({ redirect: back.toString() });
}
