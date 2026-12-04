import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const PLANS = {
  starter: { product: process.env.POLAR_STARTER_MONTHLY_PRODUCT_ID || "17912879-cab0-452a-ac22-dc27646e36d4", searches: 150, teardowns: 40 },
  pro: { product: process.env.POLAR_PRO_MONTHLY_PRODUCT_ID || "3e875336-7167-4baf-916b-55b39d85c23c", searches: 400, teardowns: 120 },
  agency: { product: process.env.POLAR_AGENCY_MONTHLY_PRODUCT_ID || "4002bac0-49ac-4878-ad5f-0b8a89f6deab", searches: 1200, teardowns: 400 },
} as const;
export type PlanKey = keyof typeof PLANS;
export type BillingInterval = "month" | "year";

const productionYearlyProducts = process.env.POLAR_SANDBOX === "true" ? undefined : {
  starter: "f93744d8-30b7-4be4-b718-ec4893697cf4",
  pro: "f11771d8-5a62-4647-be2d-48815d5c9ae9",
  agency: "81ead3bd-d38f-4156-8faa-bd56e0278fea",
};

const yearlyProducts: Record<PlanKey, string | undefined> = {
  starter: process.env.POLAR_STARTER_YEARLY_PRODUCT_ID ?? productionYearlyProducts?.starter,
  pro: process.env.POLAR_PRO_YEARLY_PRODUCT_ID ?? productionYearlyProducts?.pro,
  agency: process.env.POLAR_AGENCY_YEARLY_PRODUCT_ID ?? productionYearlyProducts?.agency,
};

const planKeys = Object.keys(PLANS) as PlanKey[];
export const yearlyAvailable = () => planKeys.every((key) => Boolean(yearlyProducts[key]));
export const billingProduct = (plan: PlanKey, interval: BillingInterval) =>
  interval === "year" ? yearlyProducts[plan] : PLANS[plan].product;

export const isPlanKey = (p: unknown): p is PlanKey => typeof p === "string" && Object.hasOwn(PLANS, p);
export function planForProduct(id?: string | null) {
  if (!id) return null;
  const monthly = planKeys.find((plan) => PLANS[plan].product === id);
  if (monthly) return { plan: monthly, interval: "month" as const };
  const yearly = planKeys.find((plan) => yearlyProducts[plan] === id);
  return yearly ? { plan: yearly, interval: "year" as const } : null;
}

export async function polar<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const base = process.env.POLAR_SANDBOX === "true" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
  const r = await fetch(`${base}${path}`, {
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
