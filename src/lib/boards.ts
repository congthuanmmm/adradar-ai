import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { r2Enabled, signedGet } from "@/lib/r2";
import { myTeam } from "@/lib/teams";

export async function ownBoard(userId: string, boardId: string) {
  const { data } = await supabaseAdmin.from("boards").select("id, name, share_slug, created_at").eq("id", boardId).eq("user_id", userId).maybeSingle();
  return data;
}

/** Owner, or a member of the team the board is shared with. */
export async function canAccessBoard(userId: string, boardId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(boardId)) return null;
  const { data } = await supabaseAdmin.from("boards").select("id, name, share_slug, created_at, user_id, team_id").eq("id", boardId).maybeSingle();
  if (!data) return null;
  if (data.user_id === userId) return data;
  if (data.team_id && (await myTeam(userId))?.id === data.team_id) return data;
  return null;
}

export async function boardItems(boardId: string, withVideo: boolean) {
  const { data } = await supabaseAdmin
    .from("board_items")
    .select("item_id, tags, note, media_key, thumb_key, created_at, items(id, kind, platform, data)")
    .eq("board_id", boardId)
    .order("created_at", { ascending: false });
  return Promise.all(
    (data ?? []).map(async (r) => ({
      ...r,
      thumbUrl: r.thumb_key && r2Enabled() ? await signedGet(r.thumb_key) : null,
      videoUrl: withVideo && r.media_key && r2Enabled() ? await signedGet(r.media_key) : null,
    })),
  );
}
