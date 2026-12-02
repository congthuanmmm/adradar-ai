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

const page = (body: string, status = 200) =>
  new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>ViralOwl</title><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem">${body}<p><a href="/app/tracker">Open product tracker</a></p>`, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

/** One-click unsubscribe (RFC 8058) from mail clients, and the confirm button below. */
export async function POST(req: Request) {
  const ok = await off(req);
  if (!req.headers.get("content-type")?.includes("form")) return new Response(null, { status: ok ? 200 : 400 });
  return ok ? page("<p>You won't get product tracker emails anymore. Alerts still show in your tracker, and you can turn emails back on there.</p>") : page("<p>This unsubscribe link is not valid.</p>", 400);
}

/** Email link scanners open links, so GET only asks for confirmation. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!validUnsubscribe(q.get("u") ?? "", q.get("s") ?? "")) return page("<p>This unsubscribe link is not valid.</p>", 400);
  return page(`<p>Stop daily product tracker emails?</p><form method="post"><button style="padding:.5rem 1rem">Unsubscribe</button></form>`);
}
