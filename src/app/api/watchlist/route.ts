import { after } from "next/server";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { checkWatch, MAX_WATCH, parseTarget, type WatchRow } from "@/lib/watch";

export const runtime = "nodejs";
export const maxDuration = 180;

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const [{ data: watches }, { data: alerts }] = await Promise.all([
    supabaseAdmin.from("watchlist").select("id, kind, value, label, last_checked_at, last_snapshot, created_at").eq("user_id", user.id).order("created_at"),
    supabaseAdmin.from("watch_alerts").select("id, watch_id, kind, title, detail, created_at, read_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
  ]);
  return json({ watches: watches ?? [], alerts: alerts ?? [], max: MAX_WATCH, unread: (alerts ?? []).filter((a) => !a.read_at).length });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const t = parseTarget(String((await req.json().catch(() => ({}))).target ?? ""));
  if (!t) return json({ error: "Enter a domain, Facebook Page link/ID or keyword" }, 400);
  const { count } = await supabaseAdmin.from("watchlist").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= MAX_WATCH) return json({ error: `You can track up to ${MAX_WATCH} brands. Remove one first.` }, 400);
  const { data: row, error } = await supabaseAdmin.from("watchlist").insert({ user_id: user.id, ...t }).select("id, user_id, kind, value, label, last_snapshot").single();
  if (error) return json({ error: error.code === "23505" ? "Already on your watchlist" : error.message }, 400);
  if (!(await overDailyCap())) after(() => checkWatch(row as WatchRow).catch(() => {}));
  return json({ watch: row });
}

export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't remove watchlist entries" }, 403);
  await supabaseAdmin.from("watchlist").delete().eq("id", new URL(req.url).searchParams.get("id")).eq("user_id", user.id);
  return json({ ok: true });
}

/** Mark all alerts read. */
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  await supabaseAdmin.from("watch_alerts").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  return json({ ok: true });
}
