import { getUser } from "@/lib/auth";
import { boardItems, canAccessBoard } from "@/lib/boards";
import { boardCsv } from "@/lib/csv";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const board = await canAccessBoard(user.id, id);
  if (!board) return new Response("Not found", { status: 404 });
  const csv = boardCsv(await boardItems(id, false));
  const name = board.name.replace(/[^\w-]+/g, "-").slice(0, 40) || "board";
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="viralowl-${name}.csv"` } });
}
