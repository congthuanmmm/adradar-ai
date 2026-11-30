"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Header, { useMe } from "@/components/Header";
import { authFetch } from "@/lib/hooks/useSession";

type Row = { id: string; url: string; screenshot_url: string | null; created_at: string; data: { score: number; page_type: string; product: string } };

export default function LandingPages() {
  const [refresh, setRefresh] = useState(0);
  const { session, ready, me } = useMe(refresh);
  const [rows, setRows] = useState<Row[]>([]);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/landing";
    if (session) authFetch(session.access_token, "/api/landing").then(async (r) => setRows((await r.json()).analyses ?? []));
  }, [session, ready]);
  async function analyze(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setBusy(true); setErr("");
    const r = await authFetch(session.access_token, "/api/landing", { method: "POST", body: JSON.stringify({ url }) });
    const j = await r.json();
    setBusy(false); setRefresh((n) => n + 1);
    if (r.ok) location.href = `/app/landing/${j.id}`;
    else setErr(j.error);
  }
  return (
    <>
      <Header refreshKey={refresh} />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Landing page analysis</h1>
        <p className="mt-1 text-sm text-zinc-500">Paste the page an ad sends traffic to. AI reads the offer, price, page structure and trust signals, and lists what is missing. Uses 1 teardown credit{me ? ` · ${me.teardown_credits ?? 0} left` : ""}.</p>
        <form onSubmit={analyze} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="lp-url" className="sr-only">Landing page URL</label>
          <input id="lp-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://store.com/products/..." inputMode="url" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
          <button disabled={busy || url.trim().length < 4} className="rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">{busy ? "Analyzing… (~30s)" : "Analyze page"}</button>
        </form>
        {err && <p role="alert" className="mt-3 text-sm text-red-400">{err}{err.includes("credits") && <> · <a href="/pricing" className="underline">Get more</a></>}</p>}
        <p className="mt-2 text-xs text-zinc-500">Tip: on a Meta ad card, click Source to find its landing page link.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {rows.map((r) => (
            <Link key={r.id} href={`/app/landing/${r.id}`} className="flex gap-3 rounded-lg border border-zinc-200 bg-surface p-3 transition-colors hover:border-cyan/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.screenshot_url ? <img src={r.screenshot_url} alt="" className="h-20 w-28 rounded object-cover object-top" /> : <div className="h-20 w-28 rounded bg-zinc-100" />}
              <div className="min-w-0 text-sm">
                <p className="truncate font-medium">{r.data.product}</p>
                <p className="truncate text-xs text-zinc-500">{r.url.replace(/^https?:\/\//, "")}</p>
                <p className="mt-1 text-xs"><span className="rounded bg-cyan/10 px-1.5">{r.data.score}/100</span> · {r.data.page_type}</p>
              </div>
            </Link>
          ))}
        </div>
        {ready && session && rows.length === 0 && <p className="mt-6 text-sm text-zinc-500">No analyses yet.</p>}
      </main>
    </>
  );
}
