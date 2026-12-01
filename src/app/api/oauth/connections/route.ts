import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Row = { client_id: string; created_at: string; last_used_at: string | null; oauth_clients: { client_name: string } | null };

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const { data } = await supabaseAdmin.from("oauth_tokens")
    .select("client_id, created_at, last_used_at, oauth_clients(client_name)")
    .eq("user_id", user.id).is("revoked_at", null).gt("refresh_expires_at", new Date().toISOString()).order("created_at", { ascending: false });
  const apps = new Map<string, { client_id: string; name: string; connected_at: string; last_used_at: string | null }>();
  for (const t of (data ?? []) as unknown as Row[])
    if (!apps.has(t.client_id)) apps.set(t.client_id, { client_id: t.client_id, name: t.oauth_clients?.client_name ?? "MCP client", connected_at: t.created_at, last_used_at: t.last_used_at });
  return json({ apps: [...apps.values()] });
}

export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const id = new URL(req.url).searchParams.get("client_id");
  if (!id) return json({ error: "client_id required" }, 400);
  const { error } = await supabaseAdmin.from("oauth_tokens").update({ revoked_at: new Date().toISOString() }).eq("user_id", user.id).eq("client_id", id).is("revoked_at", null);
  if (error) return json({ error: "Could not disconnect the app. Try again." }, 503);
  return json({ ok: true });
}
