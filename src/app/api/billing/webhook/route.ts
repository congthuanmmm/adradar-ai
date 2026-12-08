import { PLANS, planForProduct, verifyWebhook } from "@/lib/billing";
import { affitorEnabled, trackRefund, trackSale } from "@/lib/affitor";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const done = (status = 202) => new Response(null, { status });

type Data = {
  id: string;
  product_id?: string;
  subscription_id?: string | null;
  created_at?: string;
  subscription?: { current_period_start?: string; current_period_end?: string };
  billing_reason?: string;
  status?: string;
  current_period_end?: string;
  cancel_at_period_end?: boolean;
  customer_id?: string;
  customer?: { id?: string; external_id?: string | null };
  metadata?: { user_id?: string; affitor_click_id?: string; reference_id?: string };
  total_amount?: number;
  tax_amount?: number;
  currency?: string;
  order_id?: string;
  amount?: number;
};

export async function POST(req: Request) {
  const body = await req.text();
  if (!verifyWebhook(body, req.headers, process.env.POLAR_WEBHOOK_SECRET ?? "")) return done(403);
  const { type, data, timestamp } = JSON.parse(body) as { type: string; data: Data; timestamp?: string };
  // Refunds carry no product or customer; only refunds of orders we recorded matter, and only for partner commissions.
  if (type === "refund.created" || type === "refund.updated") {
    if (!affitorEnabled() || !data.order_id || data.status !== "succeeded") return done();
    const { data: order, error } = await supabaseAdmin.from("billing_orders").select("order_id").eq("order_id", data.order_id).maybeSingle();
    if (error) return done(500);
    if (!order) return done();
    const result = await trackRefund({ id: data.id, status: data.status, order_id: data.order_id, amount: data.amount, tax_amount: data.tax_amount });
    return result.retry ? done(500) : done();
  }
  const product = planForProduct(data.product_id);
  // Checkout metadata is set server-side; it covers buyers Polar matched to an older customer without our external ID.
  const userId = data.customer?.external_id ?? data.metadata?.user_id;
  // The Polar organization also sells other products; only ViralOwl plans bought by a ViralOwl user matter here.
  if (!product || !userId) return done();
  const { plan, interval } = product;
  const { data: profile, error: profileError } = await supabaseAdmin.from("profiles").select("id, polar_subscription_id").eq("id", userId).maybeSingle();
  if (profileError) return done(500);
  if (!profile) return done();
  const eventAt = timestamp ?? data.created_at ?? new Date().toISOString();
  // Only a customer Polar tied to this account may open its portal; an email-matched customer belongs to someone else.
  const customerId = data.customer?.external_id === userId ? (data.customer?.id ?? data.customer_id) : null;
  if (customerId) {
    const { error } = await supabaseAdmin.from("profiles").update({ polar_customer_id: customerId }).eq("id", userId);
    if (error) return done(500);
  }

  if (type === "order.paid" && data.subscription_id) {
    const { error } = await supabaseAdmin.rpc("apply_subscription_order", {
      p_order: data.id,
      p_user: userId,
      p_plan: plan,
      p_searches: PLANS[plan].searches,
      p_teardowns: PLANS[plan].teardowns,
      p_sub: data.subscription_id,
      p_reset: data.billing_reason !== "subscription_update",
      p_interval: interval,
      p_paid_at: eventAt,
      p_period_start: data.subscription?.current_period_start ?? null,
      p_period_end: data.subscription?.current_period_end ?? null,
    });
    if (error) return done(500);
    // A transient failure is retried by Polar; Affitor ignores an order id it already recorded.
    if (affitorEnabled() && (await trackSale(userId, data)).retry) return done(500);
  } else if ((type === "subscription.active" || type === "subscription.updated") && (data.status === "active" || data.status === "trialing")) {
    const fields = { plan_renews_at: data.current_period_end ?? null, plan_cancels: !!data.cancel_at_period_end };
    const update = supabaseAdmin
      .from("profiles")
      .update(interval === "month" ? { ...fields, plan, polar_subscription_id: data.id } : fields)
      .eq("id", userId);
    const { error } = await (interval === "month" && !profile.polar_subscription_id
      ? update.eq("billing_interval", "month").is("polar_subscription_id", null)
      : update.eq("billing_interval", interval).eq("polar_subscription_id", data.id));
    if (error) return done(500);
  } else if (type === "subscription.revoked" && profile.polar_subscription_id === data.id) {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        plan: "free", search_credits: 0, teardown_credits: 0,
        polar_subscription_id: null, plan_renews_at: null, plan_cancels: false,
        billing_interval: "month", billing_paid_at: eventAt,
        annual_paid_start: null, annual_paid_end: null, credits_refresh_at: null,
      })
      .eq("id", userId)
      .eq("polar_subscription_id", data.id);
    if (error) return done(500);
  }
  return done();
}
