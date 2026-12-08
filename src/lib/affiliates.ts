import "server-only";
import { canonicalEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const REF_COOKIE = "vo_ref";
export const REF_COOKIE_DAYS = 60;
export const MIN_PAYOUT_CENTS = 5000;

export const normalizeCode = (code: unknown) => {
  const c = String(code ?? "").trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{1,31}$/.test(c) ? c : null;
};

export function readRefCookie(req: Request) {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${REF_COOKIE}=([^;]+)`));
  return m ? normalizeCode(decodeURIComponent(m[1])) : null;
}

export const isSelfReferral = (userId: string, email: string | undefined, affiliate: { user_id: string; email?: string | null }) =>
  userId === affiliate.user_id || (!!email && !!affiliate.email && canonicalEmail(email) === canonicalEmail(affiliate.email));

/** The paid window starts at the referred user's first commission and lasts `months` calendar months. */
export const withinWindow = (firstPaidAt: string | null, at: string, months: number) => {
  if (!firstPaidAt) return true;
  const end = new Date(firstPaidAt);
  end.setUTCMonth(end.getUTCMonth() + months);
  return Date.parse(at) < end.getTime();
};

export const commissionCents = (netCents: number, rate: number) => Math.max(0, Math.round(netCents * rate));

/** Refunded money excludes the tax that was refunded with it. */
export const refundedNet = (o: { refunded_amount?: number; refunded_tax_amount?: number }) => Math.max(0, (o.refunded_amount ?? 0) - (o.refunded_tax_amount ?? 0));

export async function attributeReferral(userId: string, email: string | undefined, code: string | null) {
  if (!code) return false;
  const { data: aff } = await supabaseAdmin.from("affiliates").select("id, user_id, status").eq("code", code).maybeSingle();
  if (!aff || aff.status !== "active") return false;
  const { data: owner } = await supabaseAdmin.auth.admin.getUserById(aff.user_id);
  if (isSelfReferral(userId, email, { user_id: aff.user_id, email: owner.user?.email })) return false;
  const { error } = await supabaseAdmin.from("referrals").insert({ user_id: userId, affiliate_id: aff.id });
  return !error;
}

type Order = { id: string; net_amount?: number; currency?: string };

/** One commission per paid order, only while the referral is inside its window. */
export async function recordCommission(userId: string, order: Order, paidAt: string) {
  if (!order.net_amount || order.net_amount <= 0) return;
  const { data: ref } = await supabaseAdmin.from("referrals").select("affiliate_id, first_paid_at, affiliates(rate, months, status)").eq("user_id", userId).maybeSingle();
  const aff = ref?.affiliates as unknown as { rate: number; months: number; status: string } | null;
  if (!ref || !aff || aff.status !== "active") return;
  if (!withinWindow(ref.first_paid_at, paidAt, aff.months)) return;
  const { error } = await supabaseAdmin.from("affiliate_commissions").upsert(
    { affiliate_id: ref.affiliate_id, user_id: userId, order_id: order.id, base_cents: order.net_amount, amount_cents: commissionCents(order.net_amount, Number(aff.rate)), currency: order.currency ?? "usd" },
    { onConflict: "order_id", ignoreDuplicates: true },
  );
  if (error) throw error;
  if (!ref.first_paid_at) await supabaseAdmin.from("referrals").update({ first_paid_at: paidAt }).eq("user_id", userId).is("first_paid_at", null);
}

/** Brings an order's commission down to what a refund leaves. Paid commissions get a negative adjustment row, netted at the next payout. */
export async function clawback(order: Order & { refunded_amount?: number; refunded_tax_amount?: number }) {
  const { data: rows } = await supabaseAdmin.from("affiliate_commissions").select("id, affiliate_id, user_id, order_id, base_cents, amount_cents, status, currency").or(`order_id.eq.${order.id},order_id.like.${order.id}:adj:%`);
  const original = rows?.find((r) => r.order_id === order.id);
  if (!original) return;
  const { data: aff } = await supabaseAdmin.from("affiliates").select("rate").eq("id", original.affiliate_id).single();
  const wanted = commissionCents(Math.max(0, original.base_cents - refundedNet(order)), Number(aff?.rate ?? 0));
  const current = (rows ?? []).reduce((s, r) => s + r.amount_cents, 0);
  const delta = wanted - current;
  if (delta >= 0) return;
  if (original.status === "pending") {
    await supabaseAdmin.from("affiliate_commissions").update({ amount_cents: original.amount_cents + delta }).eq("id", original.id);
    return;
  }
  await supabaseAdmin.from("affiliate_commissions").upsert(
    { affiliate_id: original.affiliate_id, user_id: original.user_id, order_id: `${order.id}:adj:${refundedNet(order)}`, base_cents: 0, amount_cents: delta, currency: original.currency },
    { onConflict: "order_id", ignoreDuplicates: true },
  );
}
