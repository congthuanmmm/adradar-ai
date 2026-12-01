import { randomBytes } from "crypto";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ownBoard } from "@/lib/boards";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't change public links" }, 403);
  const { id } = await params;
  const board = await ownBoard(user.id, id);
  if (!board) return json({ error: "Not found" }, 404);
  const body = await req.json().catch(() => null);
  if (typeof body?.enabled !== "boolean") return json({ error: "Set enabled to true or false" }, 400);
  const { enabled } = body;
  const slug = enabled ? board.share_slug ?? randomBytes(9).toString("base64url") : null;
  const { error } = await supabaseAdmin.from("boards").update({ share_slug: slug }).eq("id", id).eq("user_id", user.id);
  if (error) return json({ error: "Could not update the public link. Try again." }, 503);
  return json({ share_slug: slug });
}
