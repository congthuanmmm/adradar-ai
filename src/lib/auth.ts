import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { apiKeyUser, isApiKey } from "@/lib/apiKeys";
import { isOAuthToken, oauthUser } from "@/lib/oauth";

export type AuthUser = { id: string; email?: string; viaKey?: boolean; oauth?: boolean };

/** Supabase session token, or a personal API key (`vo_...`) for the REST API and MCP. */
export async function getUser(req: Request): Promise<AuthUser | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || req.headers.get("x-api-key")?.trim();
  if (!token) return null;
  if (isApiKey(token)) {
    const u = await apiKeyUser(token);
    return u && { ...u, viaKey: true };
  }
  if (isOAuthToken(token)) {
    const u = await oauthUser(token);
    return u && { ...u, viaKey: true, oauth: true };
  }
  const { data } = await supabaseAdmin.auth.getUser(token);
  return data.user ? { id: data.user.id, email: data.user.email } : null;
}

export function isAdmin(email?: string | null) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase());
  return list.includes(email.toLowerCase());
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
