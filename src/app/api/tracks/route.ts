import { after } from "next/server";
import { getUser, isAdmin, json } from "@/lib/auth";
import { trackLimit } from "@/lib/plan";
import { productUrl } from "@/lib/products";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { checkTracks, type TrackRow } from "@/lib/tracker";

export const runtime = "nodejs";
export const maxDuration = 180;

async function limitFor(user: { id: string; email?: string }) {
  const { data } = await supabaseAdmin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  return trackLimit(data?.plan, isAdmin(user.email));
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const [{ data: tracks }, { data: alerts }, max, { data: prof }] = await Promise.all([
    supabaseAdmin.from("product_tracks").select("id, url, domain, title, image, last_checked_at, last_snapshot, history, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabaseAdmin.from("product_alerts").select("id, track_id, kind, title, created_at, read_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    limitFor(user),
    supabaseAdmin.from("profiles").select("track_emails").eq("id", user.id).maybeSingle(),
  ]);
  return json({ tracks: tracks ?? [], alerts: alerts ?? [], max, emails: prof?.track_emails !== false, unread: (alerts ?? []).filter((a) => !a.read_at).length });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to track products" }, 401);
  const body = await req.json().catch(() => ({}));
  const raw = String(body.url ?? "").trim();
  const link = productUrl(/^https?:\/\//i.test(raw) ? raw : /^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+\//u.test(raw) ? `https://${raw}` : "");
  if (!link) return json({ error: "Paste a store product link, like store.com/products/name" }, 400);
  const max = await limitFor(user);
  if (!max) return json({ error: "Product tracking is on paid plans", code: "PAID_ONLY" }, 402);
  const { count } = await supabaseAdmin.from("product_tracks").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= max) return json({ error: `Your plan tracks up to ${max} products. Remove one first.`, code: "LIMIT" }, 400);
  const title = String(body.title ?? "").trim().slice(0, 200) || link.handle.replace(/-/g, " ");
  const image = typeof body.image === "string" && /^https:\/\//.test(body.image) ? body.image.slice(0, 500) : null;
  const { data: row, error } = await supabaseAdmin
    .from("product_tracks")
    .insert({ user_id: user.id, url: link.url, domain: link.domain, title, image })
    .select("id, user_id, url, title, last_snapshot, history")
    .single();
  if (error) return json({ error: error.code === "23505" ? "Already tracking this product" : "Could not track this product" }, 400);
  if (!(await overDailyCap())) after(() => checkTracks([row as TrackRow]).catch(() => {}));
  return json({ track: row });
}

export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (user.oauth) return json({ error: "Connected apps can't remove tracked products" }, 403);
  await supabaseAdmin.from("product_tracks").delete().eq("id", new URL(req.url).searchParams.get("id")).eq("user_id", user.id);
  return json({ ok: true });
}

/** Mark the product alerts the user has seen as read, or turn alert emails on/off. */
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const { ids, emails } = await req.json().catch(() => ({}));
  if (typeof emails === "boolean") {
    await supabaseAdmin.from("profiles").update({ track_emails: emails }).eq("id", user.id);
    return json({ ok: true, emails });
  }
  if (!Array.isArray(ids) || !ids.length) return json({ error: "ids required" }, 400);
  await supabaseAdmin.from("product_alerts").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).in("id", ids.slice(0, 100).map(String)).is("read_at", null);
  return json({ ok: true });
}
