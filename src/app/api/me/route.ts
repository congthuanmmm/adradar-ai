import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { data } = await supabaseAdmin.from("profiles").select("plan, search_credits, teardown_credits").eq("id", user.id).maybeSingle();
  return json({ email: user.email, admin: isAdmin(user.email), ...data });
}
