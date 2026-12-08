"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { SITE_URL } from "@/lib/site";

type Me = {
  affiliate: { code: string; paypal_email: string; rate: number; months: number; status: string } | null;
  stats?: { clicks: number; signups: number; paying: number; pending_cents: number; paid_cents: number };
  recent?: { amount_cents: number; status: string; created_at: string }[];
  minPayoutCents?: number;
};
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

export default function AffiliateDashboard() {
  const { session, ready } = useSession();
  const [me, setMe] = useState<Me | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/affiliate";
    if (session) authFetch(session.access_token, "/api/affiliate/me").then(async (r) => r.ok && setMe(await r.json()));
  }, [session, ready]);
  const panel = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
  if (!me) return <main className="mx-auto max-w-3xl px-4 py-8"><p className="text-sm text-zinc-500">Loading…</p></main>;
  if (!me.affiliate) return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Affiliate program</h1>
      <p className="mt-3 text-zinc-600">This account is not an affiliate yet. Earn 30% recurring for 12 months on every customer you refer.</p>
      <Link href="/affiliates" className="btn-grad mt-5 inline-block rounded-full px-5 py-2.5 font-medium">See how to join</Link>
    </main>
  );
  const { affiliate: a, stats: s } = me;
  const link = `${SITE_URL}/?ref=${a.code}`;
  const min = me.minPayoutCents ?? 5000;
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Affiliate dashboard</h1>
      {a.status === "paused" && <p role="alert" className="rounded-xl border border-magenta/40 bg-magenta/10 p-3 text-sm">Your affiliate account is paused. New referrals are not tracked. Contact support for details.</p>}
      <section className={panel}>
        <h2 className="font-semibold">Your link</h2>
        <div className="mt-3 flex gap-2">
          <input readOnly aria-label="Your referral link" value={link} onFocus={(e) => e.target.select()} className="flex-1 rounded border px-2 py-1.5 font-mono text-xs" />
          <button onClick={() => { void navigator.clipboard.writeText(link); setCopied(true); }} className="rounded border px-3 text-xs">{copied ? "Copied" : "Copy"}</button>
        </div>
        <p className="mt-2 text-xs text-zinc-500">{Math.round(a.rate * 100)}% of each payment for {a.months} months. Paid to {a.paypal_email} once you reach {usd(min)}. Any ViralOwl page works with <code>?ref={a.code}</code>.</p>
      </section>
      <section className={`${panel} grid grid-cols-2 gap-4 sm:grid-cols-5`}>
        {[["Clicks", s?.clicks], ["Sign-ups", s?.signups], ["Paying", s?.paying]].map(([l, v]) => <div key={String(l)}><div className="text-sm text-zinc-500">{l}</div><div className="text-2xl font-bold">{v ?? 0}</div></div>)}
        <div><div className="text-sm text-zinc-500">Pending</div><div className="text-2xl font-bold">{usd(s?.pending_cents ?? 0)}</div></div>
        <div><div className="text-sm text-zinc-500">Paid</div><div className="text-2xl font-bold">{usd(s?.paid_cents ?? 0)}</div></div>
      </section>
      <section className={panel}>
        <h2 className="font-semibold">Recent commissions</h2>
        <ul className="mt-3 divide-y divide-white/10 text-sm">
          {(me.recent ?? []).map((c, i) => <li key={i} className="flex justify-between py-2"><span>{new Date(c.created_at).toLocaleDateString()}</span><span>{usd(c.amount_cents)} · {c.status}</span></li>)}
          {(me.recent ?? []).length === 0 && <li className="py-2 text-zinc-500">No commissions yet.</li>}
        </ul>
      </section>
    </main>
  );
}
