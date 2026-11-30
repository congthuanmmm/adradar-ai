import { json } from "@/lib/auth";
import { cronAuthorized } from "@/lib/cron";
import { refreshDemo } from "@/lib/demo";
import { overDailyCap } from "@/lib/spend";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ error: "Unauthorized" }, 401);
  if (await overDailyCap()) return json({ skipped: "daily cap" });
  return json(await refreshDemo());
}
