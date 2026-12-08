import { json } from "@/lib/auth";
import { normalizeCode } from "@/lib/affiliates";
import { ipHash } from "@/lib/ip";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** Counts one click per visitor per affiliate per day; unknown or paused codes are ignored. */
export async function POST(req: Request) {
  const { code } = await req.json().catch(() => ({}));
  const c = normalizeCode(code);
  if (!c) return json({ ok: false }, 400);
  const { data: aff } = await supabaseAdmin.from("affiliates").select("id, status").eq("code", c).maybeSingle();
  if (!aff || aff.status !== "active") return json({ ok: false });
  await supabaseAdmin.from("affiliate_clicks").upsert({ affiliate_id: aff.id, ip_hash: ipHash(req) }, { onConflict: "affiliate_id,day,ip_hash", ignoreDuplicates: true });
  return json({ ok: true });
}
