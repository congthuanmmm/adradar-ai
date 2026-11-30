import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { boardItems, canAccessBoard } from "@/lib/boards";
import { myTeam } from "@/lib/teams";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await params;
  const board = await canAccessBoard(user.id, id);
  if (!board) return json({ error: "Not found" }, 404);
  const { user_id, ...rest } = board;
  return json({ board: { ...rest, mine: user_id === user.id }, items: await boardItems(id, true) });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't delete boards" }, 403);
  const { id } = await params;
  await supabaseAdmin.from("boards").delete().eq("id", id).eq("user_id", user.id);
  return json({ ok: true });
}

/** Owner toggles sharing the board with their team. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't change board sharing" }, 403);
  const { id } = await params;
  const { shared } = await req.json().catch(() => ({}));
  const team = shared ? await myTeam(user.id) : null;
  if (shared && !team) return json({ error: "Create or join a team first" }, 400);
  const { data } = await supabaseAdmin.from("boards").update({ team_id: team?.id ?? null }).eq("id", id).eq("user_id", user.id).select("id, team_id").maybeSingle();
  if (!data) return json({ error: "Not found" }, 404);
  return json({ board: data });
}
