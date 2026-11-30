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
  const { enabled } = await req.json().catch(() => ({ enabled: true }));
  const slug = enabled ? board.share_slug ?? randomBytes(9).toString("base64url") : null;
  await supabaseAdmin.from("boards").update({ share_slug: slug }).eq("id", id);
  return json({ share_slug: slug });
}
