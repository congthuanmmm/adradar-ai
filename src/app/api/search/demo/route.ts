import { json } from "@/lib/auth";
import { demoQueries, readDemo } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  const [demo, queries] = await Promise.all([q.length >= 2 ? readDemo(q) : null, demoQueries()]);
  return json({ ...(demo ?? { items: null, savedAt: null }), queries });
}
