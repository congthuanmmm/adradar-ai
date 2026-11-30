import { getUser, json } from "@/lib/auth";
import { collectSearch } from "@/lib/api/internal";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!(await getUser(req))) return json({ error: "Unauthorized" }, 401);
  const b = await req.json().catch(() => ({}));
  const r = await collectSearch(req.headers.get("authorization") ?? `Bearer ${req.headers.get("x-api-key")}`, String(b.query ?? ""), String(b.country ?? "US"), Number(b.limit ?? 20));
  return json(r.body, r.status);
}
