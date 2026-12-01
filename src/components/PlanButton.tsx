"use client";

import { useEffect, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";

/** Opens the Polar customer portal, where paid users change plan, update cards or cancel. */
export async function openBilling(token: string) {
  const r = await authFetch(token, "/api/billing/portal", { method: "POST" });
  const j = await r.json().catch(() => ({}));
  if (j.url) location.href = j.url;
  return j.error as string | undefined;
}

export default function PlanButton({ plan, label, className }: { plan: string; label: string; className: string }) {
  const { session, ready } = useSession();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    if (!session) {
      location.href = `/login?mode=signup&next=${encodeURIComponent(`/pricing?plan=${plan}`)}`;
      return;
    }
    setBusy(true);
    setErr("");
    const r = await authFetch(session.access_token, "/api/billing/checkout", { method: "POST", body: JSON.stringify({ plan }) });
    const j = await r.json().catch(() => ({}));
    if (j.url) return void (location.href = j.url);
    const e = j.code === "HAS_PLAN" ? await openBilling(session.access_token) : j.error;
    setErr(e ?? "");
    setBusy(false);
  }

  useEffect(() => {
    if (ready && session && new URLSearchParams(location.search).get("plan") === plan) go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session, plan]);

  return (
    <>
      <button type="button" onClick={go} disabled={busy} className={className}>{busy ? "Opening checkout…" : label}</button>
      {err && <p className="mt-2 text-center text-xs text-red-400">{err}</p>}
    </>
  );
}
