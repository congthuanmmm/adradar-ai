import { memberIds } from "@/lib/teams";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { writeBrief, type Teardown } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const maxDuration = 120;
const DAILY_BRIEFS = 20;
const clip = (v: unknown, n: number) => Array.from(String(v)).slice(0, n).join("");

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { teardownId, product } = await req.json().catch(() => ({}));
  if (!product?.name || !product?.benefits) return json({ error: "Product name and benefits are required" }, 400);
  const { data: t } = await supabaseAdmin.from("teardowns").select("id, result").eq("id", teardownId).in("user_id", await memberIds(user.id)).maybeSingle();
  if (!t) return json({ error: "Teardown not found" }, 404);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await supabaseAdmin.from("briefs").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= DAILY_BRIEFS) return json({ error: "Daily brief limit reached" }, 429);
  if (await overDailyCap()) return json({ error: "Daily AI budget reached" }, 429);
  try {
    const clean = { name: clip(product.name, 100), benefits: clip(product.benefits, 600), price: product.price ? clip(product.price, 40) : undefined, audience: product.audience ? clip(product.audience, 200) : undefined };
    const { data: result } = await writeBrief(t.result as Teardown, clean);
    const { data: row, error } = await supabaseAdmin.from("briefs").insert({ user_id: user.id, teardown_id: t.id, product: clean, result }).select("id, result, product, created_at").single();
    if (error) throw error;
    return json({ brief: row });
  } catch (e) {
    return json({ error: (e as Error).message || "Brief failed" }, 502);
  }
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const teardownId = new URL(req.url).searchParams.get("teardownId");
  const { data } = await supabaseAdmin.from("briefs").select("id, result, product, created_at").eq("user_id", user.id).eq("teardown_id", teardownId).order("created_at", { ascending: false });
  return json({ briefs: data ?? [] });
}
