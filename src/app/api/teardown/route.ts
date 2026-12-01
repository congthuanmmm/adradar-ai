import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { scoreHook, teardownVideo, type Teardown } from "@/lib/ai/gemini";
import { fetchVideoBytes } from "@/lib/media";
import { memberIds } from "@/lib/teams";
import { canAccessBoard } from "@/lib/boards";
import type { AdData, VideoData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const params = new URL(req.url).searchParams;
  const id = params.get("id");
  const board = params.get("board");
  let q = supabaseAdmin.from("teardowns").select("id, item_id, user_id, result, created_at, items(kind, platform, data)").in("user_id", await memberIds(user.id));
  if (board) {
    if (!(await canAccessBoard(user.id, board))) return json({ teardowns: [] });
    const { data: rows } = await supabaseAdmin.from("board_items").select("item_id").eq("board_id", board);
    q = q.in("item_id", (rows ?? []).map((r) => r.item_id));
  } else q = id ? q.eq("id", id) : q.order("created_at", { ascending: false }).limit(50);
  const { data } = await q;
  return json({ teardowns: data ?? [] });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to run a teardown" }, 401);
  const { itemId } = await req.json().catch(() => ({}));
  const { data: item } = await supabaseAdmin.from("items").select("id, kind, platform, data").eq("id", itemId).maybeSingle();
  if (!item) return json({ error: "Item not found" }, 404);
  const itemData = item.data as AdData | VideoData;

  const { data: existing } = await supabaseAdmin.from("teardowns").select("id").in("user_id", await memberIds(user.id)).eq("item_id", itemId).limit(1).maybeSingle();
  if (existing) return json({ id: existing.id, reused: true });
  if (itemData.platform !== "youtube" && !itemData.videoUrl)
    return json({ error: itemData.platform === "facebook" ? "Facebook organic videos can't be downloaded for a teardown. Pick a TikTok, Reels, YouTube Shorts or Meta ad item instead." : "This item has no downloadable video yet, so it can't be torn down" }, 422);

  if (await overDailyCap()) return json({ error: "Daily AI budget reached. Please try again tomorrow." }, 429);
  const { data: left } = await supabaseAdmin.rpc("consume_credit", { p_user: user.id, p_kind: "teardown" });
  if (left === null) return json({ error: "You are out of teardown credits", code: "NO_CREDITS" }, 402);

  try {
    const d = item.data as AdData | VideoData;
    const context =
      d.platform === "meta"
        ? `Paid Meta ad by "${d.pageName}". Running ${d.daysRunning} days, ${d.variantCount} variants. Headline: ${d.title ?? ""}. Primary text: ${d.body}. CTA: ${d.cta ?? ""}. Landing page: ${d.linkUrl ?? ""} (${d.funnel}).`
        : `Organic ${d.platform} video by @${d.creator}: "${d.title}". ${d.views} views, ${d.likes} likes, posted ${d.publishedAt}, ${d.duration}s.`;
    const video = d.platform === "youtube" ? { youtubeUrl: `https://www.youtube.com/watch?v=${d.externalId}` } : await fetchVideoBytes(d);
    const { data: result, costUsd } = await Promise.race([
      teardownVideo(video, context),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("AI is busy right now. Your credit was refunded, please retry.")), 250_000)),
    ]);
    const { data: row, error } = await supabaseAdmin.from("teardowns").insert({ user_id: user.id, item_id: itemId, result, cost_usd: costUsd }).select("id").single();
    if (error?.code === "23505") {
      const { data: dup } = await supabaseAdmin.from("teardowns").select("id").eq("user_id", user.id).eq("item_id", itemId).maybeSingle();
      if (!dup) throw error;
      await supabaseAdmin.rpc("refund_credit", { p_user: user.id, p_kind: "teardown" });
      return json({ id: dup.id, reused: true });
    }
    if (error) throw error;
    return json({ id: row.id });
  } catch (e) {
    await supabaseAdmin.rpc("refund_credit", { p_user: user.id, p_kind: "teardown" });
    return json({ error: (e as Error).message || "Teardown failed" }, 502);
  }
}

/** Backfills hook score + rewrites on teardowns saved before they were part of the schema. Text-only, no credit. */
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await req.json().catch(() => ({}));
  const { data: row } = await supabaseAdmin.from("teardowns").select("id, result").eq("id", id).in("user_id", await memberIds(user.id)).maybeSingle();
  if (!row) return json({ error: "Teardown not found" }, 404);
  const t = row.result as Teardown;
  if (t.hook.score != null && t.hook.rewrites?.length) return json({ hook: t.hook });
  if (await overDailyCap()) return json({ error: "Daily AI budget reached. Please try again tomorrow." }, 429);
  const hook = { ...t.hook, ...(await scoreHook(t)) };
  await supabaseAdmin.from("teardowns").update({ result: { ...t, hook } }).eq("id", row.id);
  return json({ hook });
}
