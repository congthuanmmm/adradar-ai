import { generateHooks, type HookPack } from "@/lib/ai/gemini";
import { getUser, json } from "@/lib/auth";
import { FREE_PREFIX, runFreeTool } from "@/lib/free";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const { product } = await req.json().catch(() => ({}));
  const p = String(product ?? "").trim().slice(0, 120);
  if (p.length < 2) return json({ error: "Enter a product name" }, 400);
  const r = await runFreeTool<HookPack>("hooks", req, p, async () => (await generateHooks(p, `${FREE_PREFIX}gemini`)).data);
  if ("error" in r) return json({ error: r.error }, r.status);
  const full = Boolean(await getUser(req));
  const d = r.data;
  return json({
    hooks: full ? d.hooks : d.hooks.slice(0, 5),
    angles: d.angles,
    ad_copy: full ? d.ad_copy : d.ad_copy.slice(0, 1),
    locked: full ? 0 : Math.max(0, d.hooks.length - 5) + Math.max(0, d.ad_copy.length - 1),
  });
}
