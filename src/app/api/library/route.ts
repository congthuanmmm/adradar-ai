import { getUser, isAdmin, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { memberIds } from "@/lib/teams";
import { readCache } from "@/lib/store";
import { FREE_LIBRARY_DAYS, isPaidPlan } from "@/lib/plan";
import type { Item, Platform } from "@/lib/types";

export const runtime = "nodejs";

type Results = Partial<Record<Platform, { ids: string[]; scores?: Record<string, number> }>>;
const PLATFORMS: Platform[] = ["meta", "tiktok_ads", "tiktok", "youtube", "reels", "facebook"];
const PAGE = 50;
/** One spelling for stored and queried tags: lowercase letters (with marks), digits, spaces and dashes. */
const normTag = (t: unknown) => String(t ?? "").toLowerCase().replace(/[^\p{L}\p{M}\p{N} -]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 30).trim();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function access(user: { id: string; email?: string }) {
  const { data } = await supabaseAdmin.from("profiles").select("plan").eq("id", user.id).maybeSingle();
  const paid = isPaidPlan(data?.plan) || isAdmin(user.email);
  return { paid, since: paid ? 0 : Date.now() - FREE_LIBRARY_DAYS * 86400_000 };
}

const counts = (results: Results, sources: Record<string, { count?: number }>) =>
  Object.fromEntries(PLATFORMS.map((p) => [p, results[p]?.ids.length ?? sources?.[p]?.count ?? 0]).filter(([, n]) => n));

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const params = new URL(req.url).searchParams;
  const id = params.get("id");
  const { paid, since } = await access(user);

  if (id) {
    if (!UUID.test(id)) return json({ error: "Not found" }, 404);
    const { data: s } = await supabaseAdmin.from("searches").select("id, query, country, keywords, created_at, note, tags, results, sources").eq("id", id).eq("user_id", user.id).maybeSingle();
    if (!s) return json({ error: "Not found" }, 404);
    if (Date.parse(s.created_at) < since) return json({ error: `Free accounts keep the last ${FREE_LIBRARY_DAYS} days of research. Upgrade to open older searches.`, code: "PAID_ONLY" }, 402);
    const results = s.results as Results | null;
    const items: Partial<Record<Platform, Item[]>> = {};
    const ids = PLATFORMS.flatMap((p) => results?.[p]?.ids ?? []);
    if (results) {
      const { data: rows } = ids.length ? await supabaseAdmin.from("items").select("id, kind, platform, data").in("id", ids) : { data: [] };
      const byId = new Map((rows ?? []).map((r) => [r.id as string, r as Item]));
      for (const p of PLATFORMS) {
        const r = results[p];
        if (r) items[p] = r.ids.map((i) => byId.get(i)).filter((x): x is Item => !!x).map((x) => ({ ...x, relevance: r.scores?.[x.id] }));
      }
    } else {
      // Searches saved before the library existed: fall back to the shared saved results for the same query.
      await Promise.all(PLATFORMS.map(async (p) => {
        const c = await readCache(p, s.query, s.country, true).catch(() => null);
        if (c?.items.length) items[p] = c.items;
      }));
    }
    const search = { id: s.id, query: s.query, country: s.country, keywords: s.keywords, created_at: s.created_at, note: s.note, tags: s.tags };
    return json({ search, items, paid });
  }

  const q = params.get("q")?.trim().slice(0, 80);
  let list = supabaseAdmin.from("searches").select("id, query, country, created_at, note, tags, results, sources").eq("user_id", user.id);
  if (q) list = list.ilike("query", `%${q.replace(/[%_\\]/g, "\\$&")}%`);
  const tag = normTag(params.get("tag"));
  if (tag) list = list.contains("tags", [tag]);
  const before = params.get("before");
  if (before && !Number.isNaN(Date.parse(before))) list = list.lt("created_at", before);
  const { data } = await list.order("created_at", { ascending: false }).limit(PAGE);
  const rows = data ?? [];

  const thumbIds = rows.flatMap((r) => PLATFORMS.flatMap((p) => (r.results as Results)?.[p]?.ids ?? []).slice(0, 4));
  const thumbs = new Map<string, string | undefined>();
  if (thumbIds.length) {
    const { data: its } = await supabaseAdmin.from("items").select("id, data").in("id", thumbIds);
    for (const it of its ?? []) thumbs.set(it.id, (it.data as { thumbnail?: string })?.thumbnail);
  }
  // An insight belongs to the search that ran it and to any later search that showed one of its videos.
  const { data: ins } = rows.length ? await supabaseAdmin.from("audience_insights").select("search_id, item_ids").in("user_id", await memberIds(user.id)).eq("ok", true).order("created_at", { ascending: false }).limit(500) : { data: [] };
  const insightCount = new Map<string, number>();
  for (const r of rows) {
    const ids = new Set(PLATFORMS.flatMap((p) => (r.results as Results)?.[p]?.ids ?? []));
    const n = (ins ?? []).filter((x) => x.search_id === r.id || (x.item_ids as string[]).some((i) => ids.has(i))).length;
    if (n) insightCount.set(r.id, n);
  }

  const { data: tagRows } = await supabaseAdmin.from("searches").select("tags").eq("user_id", user.id).neq("tags", "{}").limit(1000);
  const tags = [...new Set((tagRows ?? []).flatMap((r) => (r.tags as string[]) ?? []))].sort();

  return json({
    paid,
    tags,
    days: FREE_LIBRARY_DAYS,
    next: rows.length === PAGE ? rows[rows.length - 1].created_at : null,
    searches: rows.map((r) => ({
      id: r.id, query: r.query, country: r.country, created_at: r.created_at, note: r.note, tags: r.tags ?? [],
      counts: counts((r.results ?? {}) as Results, r.sources as Record<string, { count?: number }>),
      thumbs: PLATFORMS.flatMap((p) => (r.results as Results)?.[p]?.ids ?? []).slice(0, 4).map((i) => thumbs.get(i)).filter(Boolean),
      insights: insightCount.get(r.id) ?? 0,
      locked: Date.parse(r.created_at) < since,
    })),
  });
}

export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  if (typeof body?.id !== "string" || !UUID.test(body.id)) return json({ error: "Not found" }, 404);
  const patch: { note?: string | null; tags?: string[] } = {};
  if ("note" in body) patch.note = String(body.note ?? "").slice(0, 2000) || null;
  if (Array.isArray(body?.tags)) patch.tags = [...new Set(body.tags.map(normTag).filter(Boolean))].slice(0, 10) as string[];
  const { data } = await supabaseAdmin.from("searches").update(patch).eq("id", body.id).eq("user_id", user.id).select("id, note, tags").maybeSingle();
  return data ? json(data) : json({ error: "Not found" }, 404);
}

export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !UUID.test(id)) return json({ error: "Not found" }, 404);
  // Detach instead of deleting so spend history stays intact.
  const { data } = await supabaseAdmin.from("searches").update({ user_id: null, note: null, tags: [] }).eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
  return data ? json({ ok: true }) : json({ error: "Not found" }, 404);
}
