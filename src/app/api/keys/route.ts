import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MAX_KEYS, newKey } from "@/lib/apiKeys";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const { data } = await supabaseAdmin.from("api_keys").select("id, name, prefix, created_at, last_used_at").eq("user_id", user.id).is("revoked_at", null).order("created_at", { ascending: false });
  return json({ keys: data ?? [], max: MAX_KEYS });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const name = String((await req.json().catch(() => ({}))).name ?? "").trim().slice(0, 40) || "API key";
  const { count } = await supabaseAdmin.from("api_keys").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("revoked_at", null);
  if ((count ?? 0) >= MAX_KEYS) return json({ error: `Up to ${MAX_KEYS} active keys. Revoke one first.` }, 400);
  const k = newKey();
  const { data, error } = await supabaseAdmin.from("api_keys").insert({ user_id: user.id, name, prefix: k.prefix, key_hash: k.hash }).select("id, name, prefix, created_at, last_used_at").single();
  if (error) return json({ error: error.message }, 500);
  return json({ key: data, secret: k.key });
}

export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "Key ID required" }, 400);
  const { error } = await supabaseAdmin.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id).is("revoked_at", null);
  if (error) return json({ error: "Could not revoke the key. Try again." }, 503);
  return json({ ok: true });
}
