import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { seedStarterWorkspace } from "@/lib/starter";
import { attributeReferral, readRefCookie } from "@/lib/affiliates";

export const runtime = "nodejs";

/**
 * Runs once after a user's first Google sign-in.
 * Email accounts are created without proving inbox ownership, so when Google links onto one,
 * whoever set that password could still sign in. The verified Google owner wins: the old password
 * is removed, its API keys and connector tokens are revoked, and other sessions are signed out. New Google accounts get the starter workspace.
 */
export async function POST(req: Request) {
  const u = await getUser(req);
  if (!u || u.viaKey) return json({ error: "Sign in first" }, 401);
  const { data: profile } = await supabaseAdmin.from("profiles").select("oauth_setup_at").eq("id", u.id).single();
  if (!profile) return json({ error: "Account not found" }, 404);
  if (profile.oauth_setup_at) return json({ ok: true });

  const token = req.headers.get("authorization")!.replace(/^Bearer\s+/i, "").trim();
  const { data } = await supabaseAdmin.auth.admin.getUserById(u.id);
  const providers = new Set((data.user?.identities ?? []).map((i) => i.provider));
  if (!providers.has("google")) return json({ ok: true });

  if (providers.has("email")) {
    if (!signedInWith(token, "oauth")) return json({ error: "Continue with Google to finish setup" }, 403);
    const now = new Date().toISOString();
    const revoked = await Promise.all([
      supabaseAdmin.from("api_keys").update({ revoked_at: now }).eq("user_id", u.id).is("revoked_at", null),
      supabaseAdmin.from("oauth_tokens").update({ revoked_at: now }).eq("user_id", u.id).is("revoked_at", null),
      supabaseAdmin.from("oauth_codes").delete().eq("user_id", u.id),
    ]);
    if (revoked.some((r) => r.error)) return json({ error: "Could not secure this account" }, 500);
    const { error } = await supabaseAdmin.rpc("clear_password", { uid: u.id });
    if (error) return json({ error: "Could not secure this account" }, 500);
    await supabaseAdmin.auth.admin.signOut(token, "others");
  } else {
    await seedStarterWorkspace(u.id).catch(() => {});
    await attributeReferral(u.id, u.email, readRefCookie(req)).catch(() => {});
  }
  await supabaseAdmin.from("profiles").update({ oauth_setup_at: new Date().toISOString() }).eq("id", u.id);
  return json({ ok: true });
}

/** The token was verified by getUser; its `amr` claim records how this session was created. */
function signedInWith(token: string, method: string) {
  try {
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return (claims.amr ?? []).some((a: { method?: string }) => a.method === method);
  } catch {
    return false;
  }
}
