import "server-only";
import { DEMO_QUERIES } from "@/lib/demoQueries";
import { readDemo } from "@/lib/store";
import { getState } from "@/lib/spend";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Item } from "@/lib/types";

const STARTER_QUERY = DEMO_QUERIES[0];

/** Gives a new account a starter board and one finished teardown from saved data, so the app is not empty on day one. Costs no data or AI spend. */
export async function seedStarterWorkspace(userId: string) {
  const demo = await readDemo(STARTER_QUERY, "US");
  if (!demo) return;
  const ranked = (list: Item[] = []) => [...list].filter((i) => (i.relevance ?? 50) >= 50).sort((a, b) => (b.relevance ?? 50) - (a.relevance ?? 50));
  const picks = [...ranked(demo.items.meta).slice(0, 3), ...ranked(demo.items.tiktok).slice(0, 3), ...ranked(demo.items.youtube).slice(0, 2)];
  if (picks.length) {
    const { data: board } = await supabaseAdmin.from("boards").insert({ user_id: userId, name: `Starter board: ${STARTER_QUERY}` }).select("id").single();
    if (board) await supabaseAdmin.from("board_items").insert(picks.map((i) => ({ board_id: board.id, item_id: i.id, tags: ["starter"] })));
  }
  // A curated template in app_state wins; otherwise the newest admin teardown of a starter item.
  const curated = await getState<{ item_id: string; result: unknown }>("starter_teardown");
  if (curated) {
    await supabaseAdmin.from("teardowns").insert({ user_id: userId, item_id: curated.item_id, result: curated.result, cost_usd: 0 });
    return;
  }
  const ids = Object.values(demo.items).flat().map((i) => i!.id);
  // Only teardowns made by admin accounts are templates; never copy a customer's work.
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const { data: owners } = admins.length ? await supabaseAdmin.from("profiles").select("id").in("email", admins) : { data: [] };
  if (!owners?.length) return;
  const { data: template } = await supabaseAdmin.from("teardowns").select("item_id, result").in("user_id", owners.map((o) => o.id)).in("item_id", ids).not("result->hook->score", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (template) await supabaseAdmin.from("teardowns").insert({ user_id: userId, item_id: template.item_id, result: template.result, cost_usd: 0 });
}
