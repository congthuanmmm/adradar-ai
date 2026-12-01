import "server-only";
import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const MAX_KEYS = 5;
/** New keys use vo_; adr_ keys issued before the rename keep working. */
export const isApiKey = (k: string) => k.startsWith("vo_") || k.startsWith("adr_");
export const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");

export function newKey() {
  const key = `vo_${randomBytes(24).toString("base64url")}`;
  return { key, prefix: key.slice(0, 10), hash: hashKey(key) };
}

export async function apiKeyUser(k: string): Promise<{ id: string; email?: string } | null> {
  if (!isApiKey(k)) return null;
  const { data } = await supabaseAdmin.from("api_keys").select("id, user_id").eq("key_hash", hashKey(k)).is("revoked_at", null).maybeSingle();
  if (!data) return null;
  await supabaseAdmin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(data.user_id);
  return { id: data.user_id, email: u.user?.email ?? undefined };
}
