import { json } from "@/lib/auth";
import { refreshDemo } from "@/lib/demo";
import { overDailyCap } from "@/lib/spend";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: "Unauthorized" }, 401);
  if (await overDailyCap()) return json({ skipped: "daily cap" });
  return json(await refreshDemo());
}
