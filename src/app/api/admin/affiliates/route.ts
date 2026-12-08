import { getUser, isAdmin, json } from "@/lib/auth";
import { MIN_PAYOUT_CENTS, normalizeCode } from "@/lib/affiliates";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function admin(req: Request) {
  const user = await getUser(req);
  return user && !user.viaKey && isAdmin(user.email) ? user : null;
}

export async function GET(req: Request) {
  if (!(await admin(req))) return json({ error: "Not found" }, 404);
  const [affs, clicks, refs, comms] = await Promise.all([
    supabaseAdmin.from("affiliates").select("id, user_id, code, paypal_email, rate, months, status, created_at").order("created_at"),
    supabaseAdmin.from("affiliate_clicks").select("affiliate_id"),
    supabaseAdmin.from("referrals").select("affiliate_id, first_paid_at"),
    supabaseAdmin.from("affiliate_commissions").select("affiliate_id, amount_cents, status"),
  ]);
  const ids = (affs.data ?? []).map((a) => a.user_id);
  const { data: profiles } = ids.length ? await supabaseAdmin.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const email = new Map((profiles ?? []).map((p) => [p.id, p.email]));
  const rows = (affs.data ?? []).map((a) => {
    const c = (comms.data ?? []).filter((x) => x.affiliate_id === a.id);
    const sum = (status: string) => c.filter((x) => x.status === status).reduce((s, x) => s + x.amount_cents, 0);
    const r = (refs.data ?? []).filter((x) => x.affiliate_id === a.id);
    return {
      ...a, email: email.get(a.user_id) ?? null,
      clicks: (clicks.data ?? []).filter((x) => x.affiliate_id === a.id).length,
      signups: r.length, paying: r.filter((x) => x.first_paid_at).length,
      pending_cents: sum("pending"), paid_cents: sum("paid"),
    };
  });
  return json({ affiliates: rows, minPayoutCents: MIN_PAYOUT_CENTS });
}

export async function POST(req: Request) {
  if (!(await admin(req))) return json({ error: "Not found" }, 404);
  const body = await req.json().catch(() => ({}));
  if (body?.action === "payout") {
    const { data, error } = await supabaseAdmin.rpc("pay_affiliate", { p_affiliate: String(body.id ?? ""), p_min: MIN_PAYOUT_CENTS, p_note: String(body.note ?? "").slice(0, 200) || null });
    if (error) return json({ error: "Could not record payout" }, 500);
    return data ? json({ paid_cents: data }) : json({ error: "Pending balance is below the payout minimum" }, 409);
  }
  const code = normalizeCode(body?.code);
  const mail = String(body?.email ?? "").trim().toLowerCase();
  const paypal = String(body?.paypal ?? "").trim();
  if (!code) return json({ error: "Code must be 2-32 characters: a-z, 0-9, dashes" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paypal)) return json({ error: "Enter the affiliate's PayPal email" }, 400);
  const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("email", mail).maybeSingle();
  if (!profile) return json({ error: "No ViralOwl account has that email. The affiliate must sign up first." }, 404);
  const { error } = await supabaseAdmin.from("affiliates").insert({ user_id: profile.id, code, paypal_email: paypal });
  if (error) return json({ error: error.code === "23505" ? "That code or account is already an affiliate" : "Could not create affiliate" }, error.code === "23505" ? 409 : 500);
  return json({ ok: true });
}

export async function PATCH(req: Request) {
  if (!(await admin(req))) return json({ error: "Not found" }, 404);
  const { id, status } = await req.json().catch(() => ({}));
  if (status !== "active" && status !== "paused") return json({ error: "Invalid status" }, 400);
  const { error } = await supabaseAdmin.from("affiliates").update({ status }).eq("id", String(id ?? ""));
  return error ? json({ error: "Could not update affiliate" }, 500) : json({ ok: true });
}
