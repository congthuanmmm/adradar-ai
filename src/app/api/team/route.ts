import { randomBytes } from "crypto";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { myTeam } from "@/lib/teams";

const MAX_MEMBERS = 10;
const code = () => randomBytes(9).toString("base64url");

async function view(userId: string) {
  const t = await myTeam(userId);
  if (!t) return { team: null };
  const { data: rows } = await supabaseAdmin.from("team_members").select("user_id, role, joined_at").eq("team_id", t.id).order("joined_at");
  const members = await Promise.all((rows ?? []).map(async (m) => {
    const { data } = await supabaseAdmin.auth.admin.getUserById(m.user_id);
    return { userId: m.user_id, email: data.user?.email ?? "", role: m.role, joinedAt: m.joined_at, you: m.user_id === userId };
  }));
  return { team: { id: t.id, name: t.team.name, role: t.role, inviteCode: t.role === "owner" ? t.team.invite_code : null, members } };
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const invite = new URL(req.url).searchParams.get("invite");
  if (invite) {
    const { data } = await supabaseAdmin.from("teams").select("name").eq("invite_code", invite).maybeSingle();
    return json({ invite: data ? { name: data.name } : null, ...(await view(user.id)) });
  }
  return json(await view(user.id));
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Unauthorized" }, 401);
  const b = await req.json().catch(() => ({}));
  const current = await myTeam(user.id);

  if (b.action === "create") {
    if (current) return json({ error: "You are already in a team" }, 400);
    const name = String(b.name ?? "").trim().slice(0, 60);
    if (!name) return json({ error: "Team name required" }, 400);
    const { data: team, error } = await supabaseAdmin.from("teams").insert({ name, owner_id: user.id, invite_code: code() }).select("id").single();
    if (error) return json({ error: error.message }, 500);
    await supabaseAdmin.from("team_members").insert({ team_id: team.id, user_id: user.id, role: "owner" });
  } else if (b.action === "join") {
    if (current) return json({ error: "Leave your current team first" }, 400);
    const { data: team } = await supabaseAdmin.from("teams").select("id").eq("invite_code", String(b.code ?? "")).maybeSingle();
    if (!team) return json({ error: "This invite link is invalid or was reset" }, 404);
    const { count } = await supabaseAdmin.from("team_members").select("user_id", { count: "exact", head: true }).eq("team_id", team.id);
    if ((count ?? 0) >= MAX_MEMBERS) return json({ error: `Teams are limited to ${MAX_MEMBERS} members` }, 400);
    await supabaseAdmin.from("team_members").insert({ team_id: team.id, user_id: user.id, role: "member" });
  } else if (!current) {
    return json({ error: "You are not in a team" }, 400);
  } else if (b.action === "leave") {
    if (current.role === "owner") {
      await supabaseAdmin.from("teams").delete().eq("id", current.id);
    } else {
      await supabaseAdmin.from("team_members").delete().eq("team_id", current.id).eq("user_id", user.id);
      await supabaseAdmin.from("boards").update({ team_id: null }).eq("team_id", current.id).eq("user_id", user.id);
    }
  } else if (b.action === "reset-invite" && current.role === "owner") {
    await supabaseAdmin.from("teams").update({ invite_code: code() }).eq("id", current.id);
  } else if (b.action === "remove" && current.role === "owner" && b.userId !== user.id) {
    await supabaseAdmin.from("team_members").delete().eq("team_id", current.id).eq("user_id", String(b.userId));
    await supabaseAdmin.from("boards").update({ team_id: null }).eq("team_id", current.id).eq("user_id", String(b.userId));
  } else {
    return json({ error: "Not allowed" }, 403);
  }
  return json(await view(user.id));
}
