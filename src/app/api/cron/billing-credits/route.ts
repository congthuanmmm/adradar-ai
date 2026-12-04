import { PLANS } from "@/lib/billing";
import { cronAuthorized } from "@/lib/cron";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!cronAuthorized(req)) return new Response(null, { status: 401 });
  const { data, error } = await supabaseAdmin.rpc("refresh_annual_credits", { p_limits: PLANS });
  if (error) return Response.json({ error: "Unable to refresh credits" }, { status: 500 });
  return Response.json({ refreshed: data });
}
