import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Notice } from "@/lib/tracker";
import { SITE_URL } from "@/lib/site";

const sign = (userId: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(`track-emails:${userId}`).digest("hex").slice(0, 32);

export const unsubscribeUrl = (userId: string) => `${SITE_URL}/api/tracks/unsubscribe?u=${encodeURIComponent(userId)}&s=${sign(userId)}`;

export function validUnsubscribe(userId: string, sig: string) {
  const want = Buffer.from(sign(userId));
  const got = Buffer.from(sig);
  return !!userId && want.length === got.length && timingSafeEqual(want, got);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One plain digest per account per daily run. */
export function alertDigest(notices: Notice[], unsubscribe = "") {
  const items = notices.flatMap((n) => n.events.map((e) => ({ ...e, url: n.url })));
  const subject = items.length === 1 ? items[0].title : `${items.length} changes on the Shopify products you track`;
  const html = `<p>Today's check found ${items.length === 1 ? "a change" : `${items.length} changes`} on products you track in ViralOwl:</p>
<ul>${items.map((i) => `<li><a href="${esc(i.url)}">${esc(i.title)}</a></li>`).join("")}</ul>
<p><a href="${SITE_URL}/app/tracker">Open your product tracker</a></p>
<p style="color:#71717a;font-size:12px">Stock and price come from the store's public product page. They are signals, not sales figures.${unsubscribe ? ` <a href="${esc(unsubscribe)}" style="color:#71717a">Stop these emails</a>` : ""}</p>`;
  return { subject, html };
}

export async function sendAlertEmail(to: string, userId: string, notices: Notice[]) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to || !notices.length) return false;
  const unsubscribe = unsubscribeUrl(userId);
  const { subject, html } = alertDigest(notices, unsubscribe);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "ViralOwl <no-reply@viralowl.app>", to, subject, html, headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
  }).catch(() => null);
  return !!r?.ok;
}
