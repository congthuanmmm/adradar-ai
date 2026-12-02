import { validUnsubscribe } from "@/lib/alert-email";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function off(req: Request) {
  const q = new URL(req.url).searchParams;
  const u = q.get("u") ?? "", s = q.get("s") ?? "";
  if (!validUnsubscribe(u, s)) return false;
  await supabaseAdmin.from("profiles").update({ track_emails: false }).eq("id", u);
  return true;
}

/** One-click unsubscribe (RFC 8058) from tracker alert emails. */
export async function POST(req: Request) {
  return new Response(null, { status: (await off(req)) ? 200 : 400 });
}

export async function GET(req: Request) {
  const ok = await off(req);
  const msg = ok ? "You won't get product tracker emails anymore. Alerts still show in your tracker, and you can turn emails back on there." : "This unsubscribe link is not valid.";
  return new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>ViralOwl</title><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem"><p>${msg}</p><p><a href="/app/tracker">Open product tracker</a></p>`, { status: ok ? 200 : 400, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
