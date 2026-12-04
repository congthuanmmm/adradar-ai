import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { data, error } = await supabaseAdmin.from("profiles").select("plan, search_credits, teardown_credits, plan_renews_at, plan_cancels, billing_interval, credits_refresh_at, polar_subscription_id").eq("id", user.id).maybeSingle();
  if (error) return json({ error: "Unable to load your profile" }, 500);
  const { polar_subscription_id, ...profile } = data ?? {};
  return json({ email: user.email, admin: isAdmin(user.email), ...profile, has_billing: Boolean(polar_subscription_id) });
}
