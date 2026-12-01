"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import Header from "@/components/Header";
import Thumbnail from "@/components/Thumbnail";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { AudienceInsight } from "@/lib/ai/gemini";
import type { Item, VideoData } from "@/lib/types";

type Row = { id: string; search_id: string | null; platforms: string[]; comment_count: number; result: AudienceInsight; created_at: string };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-zinc-200 bg-surface p-4">
    <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
    <div className="text-sm">{children}</div>
  </section>
);
const List = ({ items, empty }: { items: string[]; empty: string }) =>
  items.length ? <ul className="list-disc space-y-1 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-zinc-500">{empty}</p>;

export default function InsightPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready } = useSession();
  const [row, setRow] = useState<Row | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/insights/${id}`;
    if (!session) return;
    authFetch(session.access_token, `/api/insights?id=${id}`).then(async (r) => {
      const j = await r.json();
      setRow(j.insights?.[0] ?? null);
      setMissing(!j.insights?.[0]);
      setItems(j.items ?? []);
    });
  }, [session, ready, id]);

  if (missing) return (<><Header /><main className="p-8 text-sm text-zinc-500">Insight not found. <Link href="/app/library" className="underline">Back to Library</Link></main></>);
  if (!row) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  const t = row.result;
  const s = t.sentiment;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 md:px-8 md:py-10">
        <div>
          <p className="eyebrow text-cyan">Audience insights</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,3vw,2rem)] font-bold tracking-tight">What the audience says</h1>
          <p className="mt-1 text-xs text-zinc-500">
            From {row.comment_count} public comments on {items.length} video{items.length === 1 ? "" : "s"} · {new Date(row.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            {row.search_id && <> · <Link href={`/app/library/${row.search_id}`} className="underline hover:text-ink">Open the search</Link></>}
          </p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((i) => (
            <a key={i.id} href={(i.data as VideoData).url} target="_blank" rel="noreferrer" title={(i.data as VideoData).title} className="w-20 shrink-0">
              <Thumbnail src={i.data.thumbnail} className="aspect-[9/14] w-20 rounded" />
            </a>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Section title="Summary"><p>{t.summary}</p><p className="mt-2 text-zinc-600"><b className="text-ink">Who they are:</b> {t.audience}</p></Section>
          <Section title="Sentiment">
            <div className="flex h-3 overflow-hidden rounded-full bg-zinc-100" aria-label={`${s.positive}% positive, ${s.neutral}% neutral, ${s.negative}% negative`}>
              <div className="bg-emerald-400" style={{ width: `${s.positive}%` }} /><div className="bg-zinc-400" style={{ width: `${s.neutral}%` }} /><div className="bg-red-400" style={{ width: `${s.negative}%` }} />
            </div>
            <p className="mt-2 text-xs text-zinc-600">{s.positive}% positive · {s.neutral}% neutral · {s.negative}% negative</p>
          </Section>
        </div>
        <Section title="What they talk about">
          <div className="grid gap-3 sm:grid-cols-2">
            {t.themes.map((th, i) => (
              <div key={i} className="rounded-lg border border-zinc-200 p-3">
                <div className="flex items-baseline justify-between gap-2"><b>{th.name}</b><span className="text-xs text-zinc-500">~{th.share}%</span></div>
                <p className="mt-1 text-zinc-600">{th.detail}</p>
                {th.quote && <p className="mt-2 border-l-2 border-cyan/50 pl-2 text-xs italic text-zinc-500">“{th.quote}”</p>}
              </div>
            ))}
          </div>
        </Section>
        <div className="grid gap-4 md:grid-cols-3">
          <Section title="Questions they ask"><List items={t.questions} empty="No real questions in the comments." /></Section>
          <Section title="Objections"><List items={t.objections} empty="No doubts or objections found." /></Section>
          <Section title="What they want"><List items={t.desires} empty="No clear desires found." /></Section>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Section title="Their words, for your copy"><div className="flex flex-wrap gap-2">{t.phrases.map((p, i) => <span key={i} className="rounded-full border border-zinc-200 px-3 py-1">“{p}”</span>)}</div></Section>
          <Section title="Hook ideas from the comments"><List items={t.hook_ideas} empty="No hook ideas." /></Section>
        </div>
        <p className="text-xs text-zinc-500">Built from public comments. Commenter names are not stored. Treat shares as rough signals, not survey results.</p>
      </main>
    </>
  );
}
