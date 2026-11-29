import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

const cap = () => Number(process.env.DAILY_SPEND_CAP_USD ?? "4");

async function spendRows() {
  const day = new Date().toISOString().slice(0, 10);
  const { data } = await supabaseAdmin.from("api_spend").select("provider, usd").eq("day", day);
  return data ?? [];
}

// Free (no-login) tools are tracked as "free:<provider>" and capped separately.
export async function todaySpend(): Promise<number> {
  return (await spendRows()).filter((r) => !r.provider.startsWith("free:")).reduce((s, r) => s + Number(r.usd), 0);
}

export async function freeSpendToday(): Promise<number> {
  return (await spendRows()).filter((r) => r.provider.startsWith("free:")).reduce((s, r) => s + Number(r.usd), 0);
}

export async function overDailyCap() {
  return (await todaySpend()) >= cap();
}

export async function addSpend(provider: string, usd: number, units = 0) {
  await supabaseAdmin.rpc("add_spend", { p_provider: provider, p_usd: usd, p_units: units });
}

export async function getState<T>(key: string): Promise<T | null> {
  const { data } = await supabaseAdmin.from("app_state").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? null;
}

export async function setState(key: string, value: unknown) {
  await supabaseAdmin.from("app_state").upsert({ key, value, updated_at: new Date().toISOString() });
}

type ProviderError = { at: string; platform: string; error: string };

export async function logProviderError(platform: string, error: string) {
  const prev = (await getState<ProviderError[]>("provider_errors")) ?? [];
  await setState("provider_errors", [{ at: new Date().toISOString(), platform, error: error.slice(0, 200) }, ...prev].slice(0, 30));
}

type Guard = { day: string; total: number; fallback: number; ratio: number; tripped: boolean };

/** Spec rule: if the Apify TikTok fallback serves >10% of today's TikTok searches, pause the fallback until tomorrow. */
export async function fallbackGuard(usedFallback?: boolean): Promise<Guard> {
  const day = new Date().toISOString().slice(0, 10);
  const g0 = await getState<Guard>("fallback_guard");
  const g = g0?.day === day ? g0 : { day, total: 0, fallback: 0, ratio: 0, tripped: false };
  if (usedFallback === undefined) return g;
  g.total++;
  if (usedFallback) g.fallback++;
  g.ratio = g.fallback / g.total;
  g.tripped = g.tripped || (g.total >= 5 && g.ratio > 0.1);
  await setState("fallback_guard", g);
  return g;
}
