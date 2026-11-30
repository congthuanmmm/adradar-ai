"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { LandingAnalysis } from "@/lib/ai/gemini";

type Row = { id: string; url: string; screenshot_url: string | null; created_at: string; data: LandingAnalysis };

function List({ title, items, tone = "" }: { title: string; items: string[]; tone?: string }) {
  if (!items?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-2 space-y-1.5 text-sm">{items.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className={tone}>•</span>{x}</li>)}</ul>
    </div>
  );
}

export default function LandingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready } = useSession();
  const [row, setRow] = useState<Row | null | undefined>(undefined);
  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/landing/${id}`;
    if (session) authFetch(session.access_token, `/api/landing?id=${id}`).then(async (r) => setRow((await r.json()).analyses?.[0] ?? null));
  }, [session, ready, id]);
  if (row === undefined) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  if (!row) return (<><Header /><main className="p-8 text-sm text-zinc-500">Not found.</main></>);
  const d = row.data;
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <div>
            <Link href="/app/landing" className="text-xs text-zinc-500">← All analyses</Link>
            <h1 className="mt-1 text-2xl font-bold">{d.product}</h1>
            <a href={row.url} target="_blank" rel="noreferrer" className="break-all text-xs text-cyan">{row.url}</a>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-zinc-500">Conversion readiness</p><p className="font-display text-3xl font-bold text-cyan">{d.score}<span className="text-base text-zinc-500">/100</span></p></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-zinc-500">Price</p><p className="mt-1 text-sm font-medium">{d.price}</p></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-zinc-500">Page type</p><p className="mt-1 text-sm font-medium">{d.page_type}</p></div>
          </div>
          <p className="text-sm text-zinc-600">{d.summary}</p>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><h2 className="font-semibold">Offer</h2><p className="mt-1 text-sm">{d.offer}</p></div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="font-semibold">Page structure</h2>
            <ol className="mt-2 space-y-1.5 text-sm">{d.structure.map((s, i) => <li key={i} className="flex gap-3"><span className="w-5 shrink-0 text-zinc-500">{i + 1}</span><span><b>{s.section}</b> <span className="text-zinc-500">· {s.purpose}</span></span></li>)}</ol>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <List title="Trust elements" items={d.trust_elements} tone="text-cyan" />
            <List title="Urgency tactics" items={d.urgency_tactics} tone="text-violet" />
            <List title="Missing vs top pages" items={d.missing} tone="text-magenta" />
            <List title="Match your ad to this page" items={d.ad_to_page_tips} tone="text-cyan" />
          </div>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {row.screenshot_url ? (
            <a href={row.screenshot_url} target="_blank" rel="noreferrer" className="block max-h-[80vh] overflow-y-auto rounded-xl border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={row.screenshot_url} alt={`Screenshot of ${row.url}`} className="w-full" />
            </a>
          ) : <p className="text-xs text-zinc-500">Screenshot unavailable for this page.</p>}
        </aside>
      </main>
    </>
  );
}
