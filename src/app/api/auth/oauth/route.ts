import { randomBytes } from "node:crypto";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { seedStarterWorkspace } from "@/lib/starter";

export const runtime = "nodejs";

/**
 * Runs once after a user's first Google sign-in.
 * Email accounts are created without proving inbox ownership, so when Google links onto one,
 * whoever set that password could still sign in. The verified Google owner wins: the old password
 * is replaced and other sessions are signed out. New Google accounts get the starter workspace.
 */
export async function POST(req: Request) {
  const u = await getUser(req);
  if (!u || u.viaKey) return json({ error: "Sign in first" }, 401);
  const { data: profile } = await supabaseAdmin.from("profiles").select("oauth_setup_at").eq("id", u.id).single();
  if (!profile) return json({ error: "Account not found" }, 404);
  if (profile.oauth_setup_at) return json({ ok: true });

  const { data } = await supabaseAdmin.auth.admin.getUserById(u.id);
  const providers = new Set((data.user?.identities ?? []).map((i) => i.provider));
  if (!providers.has("google")) return json({ ok: true });

  if (providers.has("email")) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(u.id, { password: randomBytes(32).toString("base64url") });
    if (error) return json({ error: "Could not secure this account" }, 500);
    const token = req.headers.get("authorization")!.replace(/^Bearer\s+/i, "").trim();
    await supabaseAdmin.auth.admin.signOut(token, "others");
  } else {
    await seedStarterWorkspace(u.id).catch(() => {});
  }
  await supabaseAdmin.from("profiles").update({ oauth_setup_at: new Date().toISOString() }).eq("id", u.id);
  return json({ ok: true });
}
