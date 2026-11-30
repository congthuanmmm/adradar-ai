import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getState } from "@/lib/spend";
import { bucketBytes, r2Enabled, VIDEO_CAP_BYTES } from "@/lib/r2";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey || !isAdmin(user.email)) return json({ error: "Not found" }, 404);
  const since = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
  const [profiles, spend, searches, sc, contacts] = await Promise.all([
    supabaseAdmin.from("profiles").select("email, created_at, plan, search_credits, teardown_credits, searches_total, teardowns_total").order("created_at", { ascending: false }).range(0, 999),
    supabaseAdmin.from("api_spend").select("day, provider, usd, units, calls").gte("day", since).order("day", { ascending: false }),
    supabaseAdmin.from("searches").select("query, country, cached, cost_usd, sources, created_at").order("created_at", { ascending: false }).limit(100),
    getState<{ remaining: number }>("scrapecreators"),
    supabaseAdmin.from("contact_messages").select("name, email, topic, message, created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const r2Bytes = r2Enabled() ? await bucketBytes().catch(() => null) : null;
  const s = searches.data ?? [];
  return json({
    users: profiles.data ?? [],
    spend: spend.data ?? [],
    searches: s,
    cacheHitRate: s.length ? s.filter((x) => x.cached).length / s.length : 0,
    scrapecreatorsRemaining: sc?.remaining ?? null,
    dailyCapUsd: Number(process.env.DAILY_SPEND_CAP_USD ?? "4"),
    r2Bytes,
    contacts: contacts.data ?? [],
    fallback: await getState("fallback_guard"),
    providerErrors: (await getState("provider_errors")) ?? [],
    r2VideoCapBytes: VIDEO_CAP_BYTES,
  });
}
