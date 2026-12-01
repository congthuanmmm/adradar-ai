import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const PLANS = {
  starter: { product: "8b5bcf9a-91fc-4f27-86e0-c1ad3b970286", searches: 150, teardowns: 40 },
  pro: { product: "825f1f73-4c5d-4902-b745-5d1ddc4755ed", searches: 400, teardowns: 120 },
  agency: { product: "54f864b7-9619-47d9-9924-68acf30d7d73", searches: 1200, teardowns: 400 },
} as const;
export type PlanKey = keyof typeof PLANS;

export const isPlanKey = (p: unknown): p is PlanKey => typeof p === "string" && Object.hasOwn(PLANS, p);
export const planForProduct = (id?: string | null) =>
  (Object.keys(PLANS) as PlanKey[]).find((k) => PLANS[k].product === id) ?? null;

export async function polar<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`https://api.polar.sh${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      "Polar-Version": "2026-10",
      "User-Agent": "ViralOwl/1.0",
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Polar ${path} ${r.status}`);
  return r.json();
}

/** Standard Webhooks signature check, keyed with the raw Polar endpoint secret. */
export function verifyWebhook(body: string, headers: Headers, secret: string, now = Date.now()) {
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigs = headers.get("webhook-signature");
  if (!id || !ts || !sigs || !secret) return false;
  if (Math.abs(now / 1000 - Number(ts)) > 300) return false;
  // Polar's SDK keys with the secret's raw bytes; plain Standard Webhooks keys with the base64 body of a `whsec_` secret.
  const keys = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) keys.push(Buffer.from(secret.slice(6), "base64"));
  const expected = keys.map((k) => createHmac("sha256", k).update(`${id}.${ts}.${body}`).digest());
  return sigs.split(" ").some((s) => {
    const [v, sig] = s.split(",");
    const got = Buffer.from(sig ?? "", "base64");
    return v === "v1" && expected.some((e) => got.length === e.length && timingSafeEqual(got, e));
  });
}
