import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { overDailyCap } from "@/lib/spend";
import { analyzeLanding } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const maxDuration = 300;

function parseUrl(raw: unknown) {
  try {
    const u = new URL(String(raw ?? "").trim().replace(/^(?!https?:\/\/)/i, "https://"));
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname)) return null;
    ["fbclid", "gclid", "ttclid"].forEach((k) => u.searchParams.delete(k));
    return u.toString();
  } catch {
    return null;
  }
}

async function readPage(url: string) {
  const r = await fetch(`https://r.jina.ai/${url}`, { headers: { "X-Return-Format": "markdown" }, signal: AbortSignal.timeout(40_000) });
  const text = await r.text();
  if (!r.ok || text.length < 200) throw new Error("Could not read this page");
  return text;
}

async function screenshot(url: string) {
  try {
    const r = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&viewport.width=1280&viewport.height=2400`, { signal: AbortSignal.timeout(40_000) });
    return ((await r.json())?.data?.screenshot?.url as string) ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to analyze a landing page" }, 401);
  const url = parseUrl((await req.json().catch(() => ({}))).url);
  if (!url) return json({ error: "Enter a valid public URL" }, 400);
  if (await overDailyCap()) return json({ error: "Daily AI budget reached. Please try again tomorrow." }, 429);
  const { data: left } = await supabaseAdmin.rpc("consume_credit", { p_user: user.id, p_kind: "teardown" });
  if (left === null) return json({ error: "You are out of teardown credits", code: "NO_CREDITS" }, 402);
  try {
    const [text, shot] = await Promise.all([readPage(url), screenshot(url)]);
    const { data, costUsd } = await Promise.race([
      analyzeLanding({ url, text }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("Analysis timed out")), 200_000)),
    ]);
    const { data: row, error } = await supabaseAdmin.from("landing_analyses").insert({ user_id: user.id, url, screenshot_url: shot, data: { ...data, cost_usd: costUsd } }).select("id").single();
    if (error) throw error;
    return json({ id: row.id });
  } catch (e) {
    await supabaseAdmin.rpc("refund_credit", { p_user: user.id, p_kind: "teardown" });
    return json({ error: `${(e as Error).message || "Analysis failed"}. Your credit was refunded.` }, 502);
  }
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Unauthorized" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  let q = supabaseAdmin.from("landing_analyses").select("id, url, screenshot_url, data, created_at").eq("user_id", user.id);
  q = id ? q.eq("id", id) : q.order("created_at", { ascending: false }).limit(50);
  const { data } = await q;
  return json({ analyses: data ?? [] });
}
