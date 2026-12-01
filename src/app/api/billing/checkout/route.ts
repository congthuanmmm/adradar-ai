import { getUser, json } from "@/lib/auth";
import { PLANS, isPlanKey, polar } from "@/lib/billing";
import { isPaidPlan } from "@/lib/plan";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  const { plan } = await req.json().catch(() => ({}));
  if (!isPlanKey(plan)) return json({ error: "Unknown plan" }, 400);
  const { data: profile } = await supabaseAdmin.from("profiles").select("plan, polar_subscription_id").eq("id", user.id).maybeSingle();
  if (isPaidPlan(profile?.plan) && profile?.polar_subscription_id)
    return json({ error: "You already have a plan. Change it from billing.", code: "HAS_PLAN" }, 409);
  const origin = new URL(req.url).origin;
  try {
    const c = await polar<{ url: string }>("/v1/checkouts/", {
      products: [PLANS[plan].product],
      external_customer_id: user.id,
      customer_email: user.email,
      success_url: `${origin}/app?checkout=success`,
      return_url: `${origin}/pricing`,
      metadata: { user_id: user.id, plan },
    });
    return json({ url: c.url });
  } catch {
    return json({ error: "Checkout is unavailable right now. Try again in a minute." }, 502);
  }
}
