import { createHash } from "node:crypto";
import { isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const PER_IP_PER_DAY = 2;

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const mail = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || mail.length > 200) return json({ error: "Enter a valid email" }, 400);
  if (typeof password !== "string" || password.length < 8 || password.length > 72) return json({ error: "Password must be 8-72 characters" }, 400);

  // Unverified signups must never claim an allowlisted admin address; admins set a password via reset email.
  if (isAdmin(mail)) return json({ error: "This email already has an account. Use \"Forgot password\" to sign in." }, 409);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const ipHash = createHash("sha256").update(`${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest("hex");
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { data: slot } = await supabaseAdmin.from("signups").insert({ ip_hash: ipHash }).select("id").single();
  const { data: recent } = await supabaseAdmin.from("signups").select("id").eq("ip_hash", ipHash).gte("created_at", since).order("id").limit(PER_IP_PER_DAY);
  if (!slot || !(recent ?? []).some((r) => r.id === slot.id)) {
    if (slot) await supabaseAdmin.from("signups").delete().eq("id", slot.id);
    return json({ error: "Too many new accounts from this network today. Please sign in instead." }, 429);
  }

  const { error } = await supabaseAdmin.auth.admin.createUser({ email: mail, password, email_confirm: true });
  if (error) {
    const taken = /already|registered|exists/i.test(error.message);
    return json({ error: taken ? "An account with this email already exists. Please sign in." : "Could not create account" }, taken ? 409 : 500);
  }
  return json({ ok: true });
}
