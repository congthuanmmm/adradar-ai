import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

const cap = () => Number(process.env.DAILY_SPEND_CAP_USD ?? "1");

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
