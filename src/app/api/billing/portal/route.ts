import { getUser, json } from "@/lib/auth";
import { polar } from "@/lib/billing";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  try {
    const { data: p } = await supabaseAdmin.from("profiles").select("polar_customer_id").eq("id", user.id).maybeSingle();
    const s = await polar<{ customer_portal_url: string }>("/v1/customer-sessions/", {
      ...(p?.polar_customer_id ? { customer_id: p.polar_customer_id } : { external_customer_id: user.id }),
      return_url: `${new URL(req.url).origin}/app`,
    });
    return json({ url: s.customer_portal_url });
  } catch {
    return json({ error: "No billing account found for this login yet." }, 404);
  }
}
