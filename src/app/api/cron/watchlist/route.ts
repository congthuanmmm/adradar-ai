import { json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { checkWatch, type WatchRow } from "@/lib/watch";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Weekly: re-check targets not checked in the last 6 days, oldest first, until the daily cap or time budget is hit. */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: "Unauthorized" }, 401);
  const started = Date.now();
  const cutoff = new Date(Date.now() - 6 * 86400_000).toISOString();
  const { data } = await supabaseAdmin.from("watchlist").select("id, user_id, kind, value, label, last_snapshot, last_checked_at").or(`last_checked_at.is.null,last_checked_at.lt.${cutoff}`).order("last_checked_at", { ascending: true, nullsFirst: true }).limit(60);
  let checked = 0, failed = 0;
  for (const w of data ?? []) {
    if (Date.now() - started > 240_000 || (await overDailyCap())) break;
    try {
      await checkWatch(w as WatchRow);
      checked++;
    } catch {
      failed++;
    }
  }
  return json({ due: data?.length ?? 0, checked, failed });
}
