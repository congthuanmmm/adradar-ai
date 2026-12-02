import { isAdmin, json } from "@/lib/auth";
import { cronAuthorized } from "@/lib/cron";
import { trackLimit } from "@/lib/plan";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { sendAlertEmail } from "@/lib/alert-email";
import { checkTracks, type Notice, type TrackRow } from "@/lib/tracker";
import { dueTracks } from "@/lib/tracking";

export const runtime = "nodejs";
export const maxDuration = 300;

const BATCH = 40;
const PAGE = 1000;

/** Daily: re-check tracked products not checked in the last 20h, within each account's current plan allowance. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ error: "Unauthorized" }, 401);
  const started = Date.now();
  const meta: { id: string; user_id: string; created_at: string; last_checked_at: string | null }[] = [];
  for (let from = 0; from < 50_000; from += PAGE) {
    const { data } = await supabaseAdmin.from("product_tracks").select("id, user_id, created_at, last_checked_at").order("id").range(from, from + PAGE - 1);
    meta.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) break;
  }
  const users = [...new Set(meta.map((r) => r.user_id))];
  const { data: profiles } = users.length ? await supabaseAdmin.from("profiles").select("id, plan, email, track_emails").in("id", users) : { data: [] };
  const limits = new Map((profiles ?? []).map((p) => [p.id, trackLimit(p.plan, isAdmin(p.email))]));
  const ids = dueTracks(meta, (uid) => limits.get(uid) ?? 0, new Date(Date.now() - 20 * 3600_000).toISOString(), 400);
  let checked = 0, missing = 0, failed = 0;
  const notices: Notice[] = [];
  for (let i = 0; i < ids.length; i += BATCH) {
    if (Date.now() - started > 200_000 || (await overDailyCap())) break;
    const { data } = await supabaseAdmin.from("product_tracks").select("id, user_id, url, title, last_snapshot, history").in("id", ids.slice(i, i + BATCH));
    try {
      const r = await checkTracks((data ?? []) as TrackRow[]);
      checked += r.checked;
      missing += r.missing;
      notices.push(...r.notices);
    } catch {
      failed += data?.length ?? 0;
    }
  }
  const emails = new Map((profiles ?? []).filter((p) => p.track_emails !== false).map((p) => [p.id, p.email as string]));
  let emailed = 0;
  for (const uid of new Set(notices.map((n) => n.userId))) {
    if (await sendAlertEmail(emails.get(uid) ?? "", uid, notices.filter((n) => n.userId === uid))) emailed++;
  }
  return json({ due: ids.length, checked, missing, failed, emailed });
}
