import { after } from "next/server";
import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canAccessBoard } from "@/lib/boards";
import { backupUrl, r2Enabled, VIDEO_CAP_BYTES } from "@/lib/r2";
import type { AdData, VideoData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { id } = await params;
  if (!(await canAccessBoard(user.id, id))) return json({ error: "Not found" }, 404);
  const { itemId, tags } = await req.json().catch(() => ({}));
  const { data: item } = await supabaseAdmin.from("items").select("id, platform, data").eq("id", itemId).maybeSingle();
  if (!item) return json({ error: "Item not found" }, 404);
  // Omitted tags keep the existing ones when an item is saved again.
  const cleanTags = Array.isArray(tags) ? { tags: tags.map((t: unknown) => String(t).slice(0, 30)).slice(0, 8) } : {};
  const { error } = await supabaseAdmin.from("board_items").upsert({ board_id: id, item_id: itemId, ...cleanTags });
  if (error) return json({ error: error.message }, 500);

  if (r2Enabled()) {
    after(async () => {
      const d = item.data as AdData | VideoData;
      const patch: Record<string, string> = {};
      try {
        if (d.thumbnail) patch.thumb_key = await backupUrl(d.thumbnail, `thumbs/${item.id}.jpg`, 5 * 1024 * 1024);
      } catch {}
      try {
        if (d.videoUrl && d.platform !== "youtube") patch.media_key = await backupUrl(d.videoUrl, `videos/${item.id}.mp4`, undefined, VIDEO_CAP_BYTES);
      } catch {}
      if (Object.keys(patch).length) await supabaseAdmin.from("board_items").update(patch).eq("board_id", id).eq("item_id", itemId);
    });
  }
  return json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't remove board items" }, 403);
  const { id } = await params;
  if (!(await canAccessBoard(user.id, id))) return json({ error: "Not found" }, 404);
  const itemId = new URL(req.url).searchParams.get("itemId");
  await supabaseAdmin.from("board_items").delete().eq("board_id", id).eq("item_id", itemId);
  return json({ ok: true });
}
