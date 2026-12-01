import { createHash } from "crypto";
import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { addSpend, overDailyCap } from "@/lib/spend";
import { analyzeAudience } from "@/lib/ai/gemini";
import { fetchComments, prepComments, type RawComment } from "@/lib/comments";
import { memberIds } from "@/lib/teams";
import { FREE_INSIGHT_PLATFORMS, INSIGHT_LIMIT, INSIGHT_PLATFORMS, isPaidPlan } from "@/lib/plan";
import type { VideoData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_ITEMS = 8;
const MIN_COMMENTS = 10;
const REUSE_MS = 7 * 86400_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLATFORM_NAME: Record<string, string> = { youtube: "YouTube Shorts", tiktok: "TikTok", reels: "Instagram Reels" };

const COLS = "id, search_id, item_ids, platforms, comment_count, result, created_at";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const params = new URL(req.url).searchParams;
  const id = params.get("id");
  const search = params.get("search");
  let q = supabaseAdmin.from("audience_insights").select(COLS).in("user_id", await memberIds(user.id)).eq("ok", true);
  if (id) {
    if (!UUID.test(id)) return json({ insights: [] });
    q = q.eq("id", id);
  } else if (search) {
    if (!UUID.test(search)) return json({ insights: [] });
    const { data: s } = await supabaseAdmin.from("searches").select("results").eq("id", search).eq("user_id", user.id).maybeSingle();
    const ids = Object.values((s?.results ?? {}) as Record<string, { ids?: string[] }>).flatMap((r) => r.ids ?? []).filter((x) => UUID.test(x));
    q = ids.length ? q.or(`search_id.eq.${search},item_ids.ov.{${ids.join(",")}}`) : q.eq("search_id", search);
  }
  const { data } = await q.order("created_at", { ascending: false }).limit(id ? 1 : 50);
  const rows = data ?? [];
  if (!id || !rows[0]) return json({ insights: rows });
  const { data: items } = await supabaseAdmin.from("items").select("id, kind, platform, data").in("id", rows[0].item_ids);
  return json({ insights: rows, items: items ?? [] });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to read audience insights" }, 401);
  const body = await req.json().catch(() => ({}));
  const ids = [...new Set((Array.isArray(body?.itemIds) ? body.itemIds : []).map(String).filter((x: string) => UUID.test(x)))].slice(0, MAX_ITEMS) as string[];
  if (!ids.length) return json({ error: "Pick at least one video" }, 400);
  const team = await memberIds(user.id);
  let searchId: string | null = null;
  if (typeof body?.searchId === "string" && UUID.test(body.searchId)) {
    const { data: own } = await supabaseAdmin.from("searches").select("id").eq("id", body.searchId).eq("user_id", user.id).maybeSingle();
    searchId = own?.id ?? null;
  }

  const { data: rows } = await supabaseAdmin.from("items").select("id, platform, data").in("id", ids);
  const videos = (rows ?? []).filter((r) => (INSIGHT_PLATFORMS as readonly string[]).includes(r.platform));
  if (!videos.length) return json({ error: "Audience insights read comments on YouTube Shorts, TikTok and Instagram Reels videos." }, 422);

  const { data: profile } = await supabaseAdmin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  const paid = isPaidPlan(profile?.plan) || isAdmin(user.email);
  if (!paid && videos.some((v) => !(FREE_INSIGHT_PLATFORMS as readonly string[]).includes(v.platform)))
    return json({ error: "TikTok and Instagram Reels audience insights are on paid plans. YouTube Shorts insights are free.", code: "PAID_ONLY" }, 402);

  const key = createHash("sha256").update(videos.map((v) => v.id).sort().join(",")).digest("hex").slice(0, 32);
  const { data: existing } = await supabaseAdmin.from("audience_insights").select("id, created_at").in("user_id", team).eq("key", key).eq("ok", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing && Date.now() - Date.parse(existing.created_at) < REUSE_MS) return json({ id: existing.id, reused: true });

  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await supabaseAdmin.from("audience_insights").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  const limit = paid ? INSIGHT_LIMIT.paid : INSIGHT_LIMIT.free;
  if ((count ?? 0) >= limit) return json({ error: `You've used today's ${limit} audience insights. Try again tomorrow.`, code: "LIMIT" }, 429);
  if (await overDailyCap()) return json({ error: "Daily AI budget reached. Please try again tomorrow." }, 429);

  const raw: RawComment[] = [];
  let costUsd = 0;
  let credits = 0;
  let units = 0;
  const failures: string[] = [];
  await Promise.all(videos.map(async (v) => {
    try {
      const b = await fetchComments(v.data as VideoData);
      raw.push(...b.comments);
      costUsd += b.costUsd; credits += b.credits; units += b.units;
    } catch (e) {
      failures.push((e as Error).message);
    }
  }));
  if (credits) await addSpend("scrapecreators-comments", costUsd, credits);
  if (units) await addSpend("youtube", 0, units);

  const comments = prepComments(raw);
  const platforms = [...new Set(videos.map((v) => v.platform))];
  const failed = (n: number) => supabaseAdmin.from("audience_insights").insert({
    user_id: user.id, search_id: searchId, key, item_ids: videos.map((v) => v.id), platforms, comment_count: n, result: {}, cost_usd: costUsd, ok: false,
  });
  if (comments.length < MIN_COMMENTS) {
    await failed(comments.length);
    return json({ error: failures.length && !raw.length ? "Comments couldn't be read right now. Please try again later." : "These videos don't have enough public comments to read the audience yet. Try videos with more comments." }, 422);
  }

  const titles = videos.map((v) => `- ${PLATFORM_NAME[v.platform]}: "${(v.data as VideoData).title.slice(0, 160)}"`).join("\n");
  const topic = typeof body?.query === "string" ? `Research topic: "${body.query.slice(0, 80)}".\n` : "";
  try {
    const { data: result, costUsd: aiCost } = await analyzeAudience(`${topic}Videos:\n${titles}`, comments);
    const { data: row, error } = await supabaseAdmin.from("audience_insights").insert({
      user_id: user.id, search_id: searchId, key, item_ids: videos.map((v) => v.id), platforms, comment_count: comments.length, result, cost_usd: costUsd + aiCost,
    }).select("id").single();
    if (error) throw error;
    return json({ id: row.id });
  } catch {
    await failed(comments.length);
    return json({ error: "AI is busy right now. Please try again in a minute." }, 502);
  }
}
