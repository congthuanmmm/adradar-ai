import { json } from "@/lib/auth";
import { cronAuthorized } from "@/lib/cron";
import { isPaidPlan } from "@/lib/plan";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { checkTracks, type TrackRow } from "@/lib/tracker";

export const runtime = "nodejs";
export const maxDuration = 300;

const BATCH = 40;

/** Daily: re-check tracked products not checked in the last 20h, oldest first, for accounts still on a paid plan. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ error: "Unauthorized" }, 401);
  const started = Date.now();
  const cutoff = new Date(Date.now() - 20 * 3600_000).toISOString();
  const { data } = await supabaseAdmin
    .from("product_tracks")
    .select("id, user_id, url, title, last_snapshot, history")
    .or(`last_checked_at.is.null,last_checked_at.lt.${cutoff}`)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(400);
  const rows = (data ?? []) as TrackRow[];
  const { data: profiles } = rows.length ? await supabaseAdmin.from("profiles").select("id, plan").in("id", [...new Set(rows.map((r) => r.user_id))]) : { data: [] };
  const paid = new Set((profiles ?? []).filter((p) => isPaidPlan(p.plan)).map((p) => p.id));
  const due = rows.filter((r) => paid.has(r.user_id));
  let checked = 0, missing = 0, failed = 0;
  for (let i = 0; i < due.length; i += BATCH) {
    if (Date.now() - started > 200_000 || (await overDailyCap())) break;
    try {
      const r = await checkTracks(due.slice(i, i + BATCH));
      checked += r.checked;
      missing += r.missing;
    } catch {
      failed += Math.min(BATCH, due.length - i);
    }
  }
  return json({ due: due.length, checked, missing, failed });
}
