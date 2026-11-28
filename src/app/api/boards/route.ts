import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { data } = await supabaseAdmin.from("boards").select("id, name, share_slug, created_at, board_items(count)").eq("user_id", user.id).order("created_at", { ascending: false });
  return json({ boards: data ?? [] });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { name } = await req.json().catch(() => ({}));
  const n = String(name ?? "").trim().slice(0, 60);
  if (!n) return json({ error: "Board name required" }, 400);
  const { data, error } = await supabaseAdmin.from("boards").insert({ user_id: user.id, name: n }).select("id, name, share_slug, created_at").single();
  if (error) return json({ error: error.message }, 500);
  return json({ board: data });
}
