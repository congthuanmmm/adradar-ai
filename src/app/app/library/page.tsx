"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Thumbnail from "@/components/Thumbnail";
import { authFetch, useSession } from "@/lib/hooks/useSession";

type Row = { id: string; query: string; country: string; created_at: string; note: string | null; tags: string[]; counts: Record<string, number>; thumbs: string[]; insights: number; locked: boolean };
const LABEL: Record<string, string> = { meta: "Meta ads", tiktok_ads: "TikTok ads", tiktok: "TikTok", youtube: "Shorts", reels: "Reels", facebook: "Facebook" };

export default function Library() {
  const { session, ready } = useSession();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [days, setDays] = useState(7);
  const [paid, setPaid] = useState(false);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);

  const [next, setNext] = useState<string | null>(null);
  async function load(token: string, before?: string) {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (tag) p.set("tag", tag);
    if (before) p.set("before", before);
    const j = await (await authFetch(token, `/api/library?${p}`)).json();
    setRows((r) => [...(before ? r ?? [] : []), ...(j.searches ?? [])]);
    setDays(j.days ?? 7); setPaid(!!j.paid); setNext(j.next ?? null); setTags(j.tags ?? []);
  }

  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/library";
    if (!session) return;
    const t = setTimeout(() => load(session.access_token), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, ready, q, tag]);

  const shown = rows ?? [];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Research library</h1>
            <p className="mt-1 text-sm text-zinc-500">Every search is saved here with the results it found. Reopening one is free and uses no credits.</p>
          </div>
          <label className="w-full sm:w-64"><span className="sr-only">Filter searches</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by product or niche" className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-cyan/60" />
          </label>
        </div>
        {!paid && <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Free accounts open the last {days} days of research. Older searches stay saved and open again on any <Link href="/pricing" className="underline">paid plan</Link>.</p>}
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {tags.map((t) => <button key={t} type="button" onClick={() => setTag(tag === t ? null : t)} className={`rounded-full border px-3 py-1 ${tag === t ? "border-cyan text-ink" : "border-white/10 text-zinc-500"}`}>#{t}</button>)}
          </div>
        )}
        {rows === null && <p className="mt-6 text-sm text-zinc-500">Loading…</p>}
        {rows?.length === 0 && <p className="mt-6 text-sm text-zinc-500">{q || tag ? "No saved searches match." : <>No research yet. <Link href="/app" className="underline">Run a search</Link> and it lands here automatically.</>}</p>}
        <div className="mt-4 space-y-2">
          {shown.map((r) => (
            <Link key={r.id} href={`/app/library/${r.id}`} className={`flex gap-3 rounded-lg border border-zinc-200 bg-surface p-3 transition-colors duration-150 hover:border-cyan/50 ${r.locked ? "opacity-60" : ""}`}>
              <div className="flex shrink-0 gap-1">
                {(r.thumbs.length ? r.thumbs : [undefined]).slice(0, 4).map((t, i) => <Thumbnail key={i} src={t} className="h-16 w-11 rounded" />)}
              </div>
              <div className="min-w-0 text-sm">
                <div className="font-medium">{r.query} <span className="text-zinc-500">· {r.country} · {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>{r.locked && <span className="ml-2 text-xs text-amber-300">Paid plan</span>}</div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {Object.entries(r.counts).map(([p, n]) => `${n} ${LABEL[p] ?? p}`).join(" · ") || "No results saved"}
                  {r.insights > 0 && ` · ${r.insights} audience insight${r.insights === 1 ? "" : "s"}`}
                </p>
                {(r.note || r.tags.length > 0) && <p className="mt-1 line-clamp-1 text-xs text-zinc-600">{r.tags.map((t) => `#${t}`).join(" ")} {r.note}</p>}
              </div>
            </Link>
          ))}
        </div>
        {next && session && <button type="button" onClick={() => load(session.access_token, next)} className="mt-4 rounded-full border border-white/10 px-4 py-1.5 text-sm hover:border-cyan/60">Load older searches</button>}
      </main>
    </>
  );
}
