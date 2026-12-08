import { getUser, json } from "@/lib/auth";
import { affitorEnabled, readClickId } from "@/lib/affitor";
import { billingProduct, isPlanKey, polar, yearlyAvailable } from "@/lib/billing";
import { isPaidPlan } from "@/lib/plan";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  const { plan, interval = "month" } = (await req.json().catch(() => ({}))) ?? {};
  if (!isPlanKey(plan)) return json({ error: "Unknown plan" }, 400);
  if (interval !== "month" && interval !== "year") return json({ error: "Unknown billing interval" }, 400);
  const product = billingProduct(plan, interval);
  if (!product || (interval === "year" && !yearlyAvailable()))
    return json({ error: "Yearly billing is currently unavailable." }, 503);
  const { data: profile } = await supabaseAdmin.from("profiles").select("plan, polar_subscription_id").eq("id", user.id).maybeSingle();
  if (isPaidPlan(profile?.plan) && profile?.polar_subscription_id)
    return json({ error: "You already have a plan. Change it from billing.", code: "HAS_PLAN" }, 409);
  const clickId = readClickId(req);
  if (!clickId && affitorEnabled()) console.info("[affitor] checkout started without an affitor_click_id cookie");
  const origin = new URL(req.url).origin;
  try {
    const body = {
      products: [product],
      external_customer_id: user.id,
      success_url: `${origin}/app?checkout=success`,
      return_url: `${origin}/pricing?interval=${interval}`,
      metadata: { user_id: user.id, plan, ...(clickId && { affitor_click_id: clickId }) },
    };
    // Polar rejects addresses it can't deliver to; the customer then types one at checkout.
    const c = await polar<{ url: string }>("/v1/checkouts/", { ...body, customer_email: user.email }).catch(() =>
      polar<{ url: string }>("/v1/checkouts/", body),
    );
    return json({ url: c.url });
  } catch {
    return json({ error: "Checkout is unavailable right now. Try again in a minute." }, 502);
  }
}
