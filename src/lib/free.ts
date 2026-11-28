import "server-only";
import { createHash } from "node:crypto";
import { ipHash } from "@/lib/ip";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { freeSpendToday, getState, setState } from "@/lib/spend";

export const FREE_PREFIX = "free:";
export const FREE_LIMITS = { hooks: 3, "hook-analyzer": 1, "brand-ads": 1 } as const;
export type FreeTool = keyof typeof FREE_LIMITS;
const cap = () => Number(process.env.FREE_TOOLS_DAILY_CAP_USD ?? "0.5");

/** Reserves one free use for this IP; returns a release() to call if the tool fails, or an error message. */
export async function reserveFreeUse(tool: FreeTool, req: Request): Promise<{ release: () => Promise<void> } | { error: string; status: number }> {
  if ((await freeSpendToday()) >= cap()) return { error: "Free tools are at today's limit. Sign up free to keep going.", status: 503 };
  const ip_hash = ipHash(req);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { data: slot } = await supabaseAdmin.from("free_uses").insert({ tool, ip_hash }).select("id").single();
  const { data: recent } = await supabaseAdmin.from("free_uses").select("id").eq("tool", tool).eq("ip_hash", ip_hash).gte("created_at", since).order("id").limit(FREE_LIMITS[tool]);
  const release = async () => {
    if (slot) await supabaseAdmin.from("free_uses").delete().eq("id", slot.id);
  };
  if (!slot || !(recent ?? []).some((r) => r.id === slot.id)) {
    await release();
    return { error: `You've used today's free ${FREE_LIMITS[tool] > 1 ? `${FREE_LIMITS[tool]} tries` : "try"}. Sign up free for 3 searches and 2 AI teardowns.`, status: 429 };
  }
  return { release };
}

const CACHE_HOURS = 24;
const cacheKey = (tool: FreeTool, input: string) => `free:${tool}:${createHash("sha256").update(input.trim().toLowerCase()).digest("hex").slice(0, 32)}`;

export async function freeCached<T>(tool: FreeTool, input: string): Promise<T | null> {
  const hit = await getState<{ at: number; data: T }>(cacheKey(tool, input));
  return hit && Date.now() - hit.at < CACHE_HOURS * 3600_000 ? hit.data : null;
}

export async function freeCache(tool: FreeTool, input: string, data: unknown) {
  await setState(cacheKey(tool, input), { at: Date.now(), data });
}

/** Cached hits are free; otherwise reserve an IP slot, run, cache, and release the slot on failure. */
export async function runFreeTool<T>(tool: FreeTool, req: Request, input: string, run: () => Promise<T>): Promise<{ data: T; cached: boolean } | { error: string; status: number }> {
  const hit = await freeCached<T>(tool, input);
  if (hit) return { data: hit, cached: true };
  const slot = await reserveFreeUse(tool, req);
  if ("error" in slot) return slot;
  try {
    const data = await run();
    await freeCache(tool, input, data);
    return { data, cached: false };
  } catch (e) {
    await slot.release();
    return { error: (e as Error).message || "Something went wrong", status: 502 };
  }
}
