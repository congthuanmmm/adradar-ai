import { getUser, json } from "@/lib/auth";
import { MIN_PAYOUT_CENTS } from "@/lib/affiliates";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** The signed-in user's own affiliate numbers; `affiliate: null` when they are not one. */
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  const { data: aff } = await supabaseAdmin.from("affiliates").select("id, code, paypal_email, rate, months, status").eq("user_id", user.id).maybeSingle();
  if (!aff) return json({ affiliate: null });
  const [clicks, refs, comms] = await Promise.all([
    supabaseAdmin.from("affiliate_clicks").select("day", { count: "exact", head: true }).eq("affiliate_id", aff.id),
    supabaseAdmin.from("referrals").select("first_paid_at").eq("affiliate_id", aff.id),
    supabaseAdmin.from("affiliate_commissions").select("amount_cents, status, currency, created_at").eq("affiliate_id", aff.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const c = comms.data ?? [];
  const sum = (status: string) => c.filter((x) => x.status === status).reduce((s, x) => s + x.amount_cents, 0);
  return json({
    affiliate: { code: aff.code, paypal_email: aff.paypal_email, rate: Number(aff.rate), months: aff.months, status: aff.status },
    stats: { clicks: clicks.count ?? 0, signups: (refs.data ?? []).length, paying: (refs.data ?? []).filter((r) => r.first_paid_at).length, pending_cents: sum("pending"), paid_cents: sum("paid") },
    recent: c.slice(0, 20), minPayoutCents: MIN_PAYOUT_CENTS,
  });
}
