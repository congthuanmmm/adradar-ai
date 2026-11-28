import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getState } from "@/lib/spend";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user || !isAdmin(user.email)) return json({ error: "Not found" }, 404);
  const since = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
  const [profiles, spend, searches, sc] = await Promise.all([
    supabaseAdmin.from("profiles").select("email, created_at, plan, search_credits, teardown_credits, searches_total, teardowns_total").order("created_at", { ascending: false }).range(0, 999),
    supabaseAdmin.from("api_spend").select("day, provider, usd, units, calls").gte("day", since).order("day", { ascending: false }),
    supabaseAdmin.from("searches").select("query, country, cached, cost_usd, sources, created_at").order("created_at", { ascending: false }).limit(100),
    getState<{ remaining: number }>("scrapecreators"),
  ]);
  const s = searches.data ?? [];
  return json({
    users: profiles.data ?? [],
    spend: spend.data ?? [],
    searches: s,
    cacheHitRate: s.length ? s.filter((x) => x.cached).length / s.length : 0,
    scrapecreatorsRemaining: sc?.remaining ?? null,
    dailyCapUsd: Number(process.env.DAILY_SPEND_CAP_USD ?? "1"),
  });
}
