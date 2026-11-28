import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { boardItems, ownBoard } from "@/lib/boards";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await params;
  const board = await ownBoard(user.id, id);
  if (!board) return json({ error: "Not found" }, 404);
  return json({ board, items: await boardItems(id, true) });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await params;
  await supabaseAdmin.from("boards").delete().eq("id", id).eq("user_id", user.id);
  return json({ ok: true });
}
