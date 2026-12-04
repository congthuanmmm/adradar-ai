"use client";

import { useEffect, useRef, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { BillingInterval } from "@/lib/billing";

/** Opens the Polar customer portal, where paid users change plan, update cards or cancel. */
export async function openBilling(token: string) {
  const r = await authFetch(token, "/api/billing/portal", { method: "POST" });
  const j = await r.json().catch(() => ({}));
  if (j.url) location.href = j.url;
  return j.error as string | undefined;
}

export default function PlanButton({ plan, interval = "month", label, className }: { plan: string; interval?: BillingInterval; label: string; className: string }) {
  const { session, ready } = useSession();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const resumed = useRef(false);

  async function go() {
    if (!session) {
      const destination = `/pricing?${new URLSearchParams({ plan, interval })}`;
      location.href = `/login?mode=signup&next=${encodeURIComponent(destination)}`;
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const r = await authFetch(session.access_token, "/api/billing/checkout", { method: "POST", body: JSON.stringify({ plan, interval }) });
      const j = await r.json().catch(() => ({}));
      if (j.url) return void (location.href = j.url);
      const error = j.code === "HAS_PLAN" ? await openBilling(session.access_token) : j.error;
      if (error) setErr(error);
    } catch {
      setErr("Unable to open checkout. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (ready && session && !resumed.current && query.get("plan") === plan && (query.get("interval") ?? "month") === interval) {
      resumed.current = true;
      go();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session, plan, interval]);

  return (
    <>
      <button type="button" onClick={go} disabled={busy} className={className}>{busy ? "Opening checkout…" : label}</button>
      {err && <p className="mt-2 text-center text-xs text-red-400">{err}</p>}
    </>
  );
}
