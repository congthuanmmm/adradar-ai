import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { myTeam } from "@/lib/teams";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const team = await myTeam(user.id);
  let q = supabaseAdmin.from("boards").select("id, name, share_slug, created_at, user_id, team_id, board_items(count)");
  q = team ? q.or(`user_id.eq.${user.id},team_id.eq.${team.id}`) : q.eq("user_id", user.id);
  const { data } = await q.order("created_at", { ascending: false });
  return json({ boards: (data ?? []).map(({ user_id, ...b }) => ({ ...b, mine: user_id === user.id })), team: team ? { id: team.id, name: team.team.name } : null });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { name, shared } = await req.json().catch(() => ({}));
  if (shared && user.oauth) return json({ error: "Connected apps can't share boards with a team" }, 403);
  const team = shared ? await myTeam(user.id) : null;
  const n = String(name ?? "").trim().slice(0, 60);
  if (!n) return json({ error: "Board name required" }, 400);
  const { data, error } = await supabaseAdmin.from("boards").insert({ user_id: user.id, name: n, team_id: team?.id ?? null }).select("id, name, share_slug, created_at").single();
  if (error) return json({ error: error.message }, 500);
  return json({ board: data });
}
