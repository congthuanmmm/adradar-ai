import "server-only";

const API = "https://api.affitor.com/api/v1/track";
export const CLICK_COOKIE = "affitor_click_id";

export const affitorEnabled = () => !!process.env.AFFITOR_API_KEY;

export function readClickId(req: Request) {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${CLICK_COOKIE}=([^;]+)`));
  const id = m ? decodeURIComponent(m[1]).trim() : "";
  return id && id.length <= 200 ? id : undefined;
}

export type AffitorResult = { ok: boolean; status: number; retry: boolean };

/**
 * One tracking call. `retry` is true only for failures a later delivery could fix (network, 5xx, rate limit).
 * 4xx answers are final, e.g. a customer who did not arrive through a partner link has nothing to attribute.
 */
async function post(path: string, body: object): Promise<AffitorResult> {
  const key = process.env.AFFITOR_API_KEY;
  if (!key) return { ok: false, status: 0, retry: false };
  try {
    const r = await fetch(`${API}/${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.warn(`[affitor] ${path} answered ${r.status}`);
    return { ok: r.ok, status: r.status, retry: r.status >= 500 || r.status === 429 };
  } catch {
    console.warn(`[affitor] ${path} unreachable`);
    return { ok: false, status: 0, retry: true };
  }
}

export function trackLead(userId: string, email: string | undefined, clickId: string | undefined) {
  if (clickId) return post("lead", { click_id: clickId, customer_key: userId, ...(email ? { email } : {}) });
  if (affitorEnabled()) console.info("[affitor] lead skipped: sign-up request carried no affitor_click_id cookie");
  return Promise.resolve({ ok: false, status: 0, retry: false });
}

type Order = {
  id: string;
  total_amount?: number;
  tax_amount?: number;
  currency?: string;
  subscription_id?: string | null;
  billing_reason?: string;
  product_id?: string;
  created_at?: string;
  metadata?: { user_id?: string; affitor_click_id?: string; reference_id?: string };
};

/** Reports a paid Polar order. Amounts are minor units; the commission basis is total minus tax. */
export function trackSale(userId: string, order: Order) {
  if (!order.total_amount || order.total_amount <= 0) return Promise.resolve({ ok: false, status: 0, retry: false });
  const clickId = order.metadata?.affitor_click_id ?? order.metadata?.reference_id;
  return post("sale", {
    transaction_id: order.id,
    customer_key: userId,
    ...(clickId ? { click_id: clickId } : {}),
    amount_cents: order.total_amount,
    tax_cents: Math.min(order.tax_amount ?? 0, order.total_amount),
    currency: (order.currency ?? "usd").toUpperCase(),
    sale_type: order.subscription_id ? "subscription" : "payment",
    is_recurring: order.billing_reason === "subscription_cycle",
    ...(order.subscription_id ? { subscription_id: order.subscription_id } : {}),
    ...(order.product_id ? { product_id: order.product_id } : {}),
    provider: "polar",
    provider_payment_id: order.id,
    ...(order.created_at ? { occurred_at: order.created_at } : {}),
  });
}

type Refund = { id: string; status?: string; order_id: string; amount?: number; tax_amount?: number };

/** Reports one succeeded Polar refund with its own amount (tax included), once per refund id. */
export function trackRefund(refund: Refund) {
  const amount = (refund.amount ?? 0) + (refund.tax_amount ?? 0);
  if (refund.status !== "succeeded" || amount <= 0) return Promise.resolve({ ok: false, status: 0, retry: false });
  return post("refund", { transaction_id: refund.order_id, refund_amount_cents: amount, refund_id: refund.id, reason: "refund" });
}
