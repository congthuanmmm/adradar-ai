import { isAdmin, json } from "@/lib/auth";
import { attributeReferral, readRefCookie } from "@/lib/affiliates";
import { canonicalEmail, isDisposableEmail } from "@/lib/email";
import { ipHash as hashIp } from "@/lib/ip";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { seedStarterWorkspace } from "@/lib/starter";

export const runtime = "nodejs";
const PER_IP_PER_DAY = 2;
const TAKEN = "An account with this email already exists. Please sign in.";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const mail = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || mail.length > 200) return json({ error: "Enter a valid email" }, 400);
  if (typeof password !== "string" || password.length < 8 || password.length > 72) return json({ error: "Password must be 8-72 characters" }, 400);
  if (isDisposableEmail(mail)) return json({ error: "Please use a permanent email address, not a temporary inbox." }, 400);

  // Unverified signups must never claim an allowlisted admin address; admins set a password via reset email.
  if (isAdmin(mail)) return json({ error: "This email already has an account. Use \"Forgot password\" to sign in." }, 409);

  const ipHash = hashIp(req);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { data: slot } = await supabaseAdmin.from("signups").insert({ ip_hash: ipHash }).select("id").single();
  const { data: recent } = await supabaseAdmin.from("signups").select("id").eq("ip_hash", ipHash).gte("created_at", since).order("id").limit(PER_IP_PER_DAY);
  if (!slot || !(recent ?? []).some((r) => r.id === slot.id)) {
    if (slot) await supabaseAdmin.from("signups").delete().eq("id", slot.id);
    return json({ error: "Too many new accounts from this network today. Please sign in instead." }, 429);
  }

  // An inbox gets one free trial; aliases still get an account, just without trial credits, so owners are never locked out.
  const canonical = canonicalEmail(mail);
  const { error: claimError } = await supabaseAdmin.from("signup_emails").insert({ canonical });
  if (claimError && claimError.code !== "23505") {
    await supabaseAdmin.from("signups").delete().eq("id", slot.id);
    return json({ error: "Could not create account" }, 500);
  }
  const trial = !claimError;

  const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email: mail, password, email_confirm: true, user_metadata: { trial } });
  if (error) {
    if (trial) await supabaseAdmin.from("signup_emails").delete().eq("canonical", canonical);
    const taken = /already|registered|exists/i.test(error.message);
    return json({ error: taken ? TAKEN : "Could not create account" }, taken ? 409 : 500);
  }
  if (created.user) {
    if (trial) await supabaseAdmin.from("signup_emails").update({ user_id: created.user.id }).eq("canonical", canonical);
    await seedStarterWorkspace(created.user.id).catch(() => {});
    await attributeReferral(created.user.id, mail, readRefCookie(req)).catch(() => {});
  }
  return json({ ok: true, trial });
}
