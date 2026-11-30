import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { synthesizePatterns, type Teardown } from "@/lib/ai/gemini";
import { canAccessBoard } from "@/lib/boards";
import { memberIds } from "@/lib/teams";
import type { AdData, VideoData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { boardId, itemIds } = await req.json().catch(() => ({}));
  const ids = [...new Set((Array.isArray(itemIds) ? itemIds : []).map(String))];
  if (ids.length < 3 || ids.length > 10) return json({ error: "Select 3 to 10 torn-down videos" }, 400);
  if (!(await canAccessBoard(user.id, String(boardId)))) return json({ error: "Board not found" }, 404);
  const { data: onBoard } = await supabaseAdmin.from("board_items").select("item_id").eq("board_id", String(boardId)).in("item_id", ids);
  const boardIds = (onBoard ?? []).map((r) => r.item_id as string);
  const { data: rows } = await supabaseAdmin.from("teardowns").select("item_id, result, items(platform, data)").in("item_id", boardIds).in("user_id", await memberIds(user.id));
  const uniq = new Map((rows ?? []).map((r) => [r.item_id as string, r]));
  if (uniq.size < 3) return json({ error: "At least 3 of the selected videos need an AI teardown first" }, 400);
  if (await overDailyCap()) return json({ error: "Daily AI budget reached" }, 429);
  const { data: left } = await supabaseAdmin.rpc("consume_credit", { p_user: user.id, p_kind: "teardown" });
  if (left === null) return json({ error: "You are out of teardown credits", code: "NO_CREDITS" }, 402);
  try {
    const list = [...uniq.values()].map((r) => {
      const it = r.items as unknown as { platform: string; data: AdData | VideoData } | null;
      const d = it?.data;
      const label = !d ? "video" : d.platform === "meta" ? `Meta ad by ${d.pageName}` : `${d.platform} by @${d.creator}: ${d.title.slice(0, 80)}`;
      return { label, t: r.result as Teardown };
    });
    const { data } = await synthesizePatterns(list);
    const { data: row, error } = await supabaseAdmin.from("patterns").insert({ user_id: user.id, board_id: boardId, item_ids: [...uniq.keys()], data }).select("id, data, item_ids, created_at").single();
    if (error) throw error;
    return json({ pattern: row });
  } catch (e) {
    await supabaseAdmin.rpc("refund_credit", { p_user: user.id, p_kind: "teardown" });
    return json({ error: (e as Error).message || "Pattern analysis failed" }, 502);
  }
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const boardId = new URL(req.url).searchParams.get("boardId");
  if (!boardId || !(await canAccessBoard(user.id, boardId))) return json({ patterns: [] });
  const { data } = await supabaseAdmin.from("patterns").select("id, data, item_ids, created_at").eq("board_id", boardId).order("created_at", { ascending: false }).limit(10);
  return json({ patterns: data ?? [] });
}
