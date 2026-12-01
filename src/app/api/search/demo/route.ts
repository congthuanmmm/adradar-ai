import { json } from "@/lib/auth";
import { demoQueries, readDemo } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const country = (sp.get("country") ?? "US").toUpperCase().slice(0, 3);
  const [demo, queries] = await Promise.all([q.length >= 2 ? readDemo(q, country) : null, demoQueries(country)]);
  return json({ ...(demo ?? { items: null, savedAt: null }), queries });
}
