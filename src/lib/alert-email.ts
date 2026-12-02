import "server-only";
import type { Notice } from "@/lib/tracker";
import { SITE_URL } from "@/lib/site";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One plain digest per account per daily run. */
export function alertDigest(notices: Notice[]) {
  const items = notices.flatMap((n) => n.events.map((e) => ({ ...e, url: n.url })));
  const subject = items.length === 1 ? items[0].title : `${items.length} changes on the Shopify products you track`;
  const html = `<p>Today's check found ${items.length === 1 ? "a change" : `${items.length} changes`} on products you track in ViralOwl:</p>
<ul>${items.map((i) => `<li><a href="${esc(i.url)}">${esc(i.title)}</a></li>`).join("")}</ul>
<p><a href="${SITE_URL}/app/tracker">Open your product tracker</a></p>
<p style="color:#71717a;font-size:12px">Stock and price come from the store's public product page. They are signals, not sales figures.</p>`;
  return { subject, html };
}

export async function sendAlertEmail(to: string, notices: Notice[]) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to || !notices.length) return false;
  const { subject, html } = alertDigest(notices);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "ViralOwl <no-reply@viralowl.app>", to, subject, html }),
  }).catch(() => null);
  return !!r?.ok;
}
