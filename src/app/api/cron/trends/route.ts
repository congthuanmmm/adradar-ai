import { json } from "@/lib/auth";
import { cronAuthorized } from "@/lib/cron";
import { overDailyCap } from "@/lib/spend";
import { scanCategory } from "@/lib/trends";

export const runtime = "nodejs";
export const maxDuration = 300;

// Manual, one-off trigger (not scheduled in vercel.json): GET /api/cron/trends?category=<slug>
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ error: "Unauthorized" }, 401);
  if (await overDailyCap()) return json({ skipped: "daily cap" });
  const category = new URL(req.url).searchParams.get("category") ?? "";
  try {
    return json(await scanCategory(category));
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
