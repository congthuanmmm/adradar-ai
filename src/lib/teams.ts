import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function myTeam(userId: string) {
  const { data } = await supabaseAdmin.from("team_members").select("team_id, role, teams(id, name, owner_id, invite_code)").eq("user_id", userId).maybeSingle();
  return data ? { id: data.team_id as string, role: data.role as "owner" | "member", team: data.teams as unknown as { id: string; name: string; owner_id: string; invite_code: string } } : null;
}

/** The user plus their teammates; used to share teardowns inside a team. */
export async function memberIds(userId: string) {
  const t = await myTeam(userId);
  if (!t) return [userId];
  const { data } = await supabaseAdmin.from("team_members").select("user_id").eq("team_id", t.id);
  return [...new Set([userId, ...(data ?? []).map((r) => r.user_id as string)])];
}
