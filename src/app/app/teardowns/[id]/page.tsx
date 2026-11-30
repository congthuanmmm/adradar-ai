"use client";

import { use, useEffect, useState } from "react";
import Header from "@/components/Header";
import WorkingNote from "@/components/WorkingNote";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { Brief, Teardown } from "@/lib/ai/gemini";
import type { AdData, VideoData } from "@/lib/types";

type Row = { id: string; result: Teardown; items: { platform: string; data: AdData | VideoData } };
type BriefRow = { id: string; result: Brief; product: { name: string } };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-zinc-200 bg-surface p-4">
    <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
    <div className="text-sm">{children}</div>
  </section>
);
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;

export default function TeardownPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready } = useSession();
  const [row, setRow] = useState<Row | null>(null);
  const [briefs, setBriefs] = useState<BriefRow[]>([]);
  const [product, setProduct] = useState({ name: "", benefits: "", price: "", audience: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [hookPending, setHookPending] = useState(false);

  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/teardowns/${id}`;
    if (!session) return;
    authFetch(session.access_token, `/api/teardown?id=${id}`).then(async (r) => {
      const found: Row | null = (await r.json()).teardowns?.[0] ?? null;
      setRow(found);
      if (found && (found.result.hook.score == null || !found.result.hook.rewrites?.length)) {
        setHookPending(true);
        const p = await authFetch(session.access_token, "/api/teardown", { method: "PATCH", body: JSON.stringify({ id }) }).finally(() => setHookPending(false));
        if (p.ok) {
          const { hook } = await p.json();
          setRow((cur) => cur && { ...cur, result: { ...cur.result, hook } });
        }
      }
    });
    authFetch(session.access_token, `/api/brief?teardownId=${id}`).then(async (r) => setBriefs((await r.json()).briefs ?? []));
  }, [session, ready, id]);

  async function brief(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setBusy(true); setErr("");
    const r = await authFetch(session.access_token, "/api/brief", { method: "POST", body: JSON.stringify({ teardownId: id, product }) });
    const j = await r.json();
    setBusy(false);
    if (r.ok) setBriefs((b) => [j.brief, ...b]);
    else setErr(j.error);
  }

  if (!row) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  const t = row.result;
  const d = row.items.data;
  const src = d.platform === "meta" ? (d as AdData).libraryUrl : (d as VideoData).url;
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.thumbnail && <img src={d.thumbnail} alt="" className="w-full rounded-lg" referrerPolicy="no-referrer" />}
          <a href={src} target="_blank" rel="noreferrer" className="block text-sm text-ink underline">Open original</a>
          <div className="rounded bg-cyan/10 p-2 text-sm"><b>Angle:</b> {t.angle}</div>
        </aside>
        <div className="space-y-4">
          <Section title="Summary"><p>{t.summary}</p><p className="mt-2"><b>Replicable formula:</b> {t.replicable_formula}</p></Section>
          <Section title="3-second hook">
            <p><b>Visual:</b> {t.hook.visual}</p><p><b>Spoken:</b> {t.hook.verbal}</p><p><b>Text overlay:</b> {t.hook.text_overlay}</p><p className="mt-1 text-zinc-600">{t.hook.why_it_works}</p>
            <div className="mt-3 grid gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-[110px_1fr]">
              <div>
                <div className="text-xs uppercase tracking-wide text-zinc-500">Hook score</div>
                {t.hook.score != null ? <div className="font-display text-3xl font-semibold">{t.hook.score}<span className="text-base text-zinc-500">/100</span></div> : hookPending ? <div className="mt-1 h-8 w-16 animate-pulse rounded bg-zinc-100" /> : <div className="mt-1 text-zinc-500">–</div>}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-zinc-500">3 rewritten hooks</div>
                {t.hook.rewrites?.length ? <ol className="mt-1 list-decimal space-y-1 pl-5">{t.hook.rewrites.map((h, i) => <li key={i}>{h}</li>)}</ol> : hookPending ? <div className="mt-1 h-14 animate-pulse rounded bg-zinc-100" /> : <p className="mt-1 text-zinc-500">Not available for this teardown yet. Try again later.</p>}
              </div>
            </div>
          </Section>
          <Section title="Storyboard">
            <table className="w-full text-left text-xs"><thead><tr className="text-zinc-500"><th className="w-12">Time</th><th>Shot</th><th>Dialogue</th><th>Purpose</th></tr></thead>
              <tbody>{t.storyboard.map((s, i) => <tr key={i} className="border-t align-top"><td className="py-1">{s.t}</td><td>{s.shot}</td><td>{s.dialogue}</td><td>{s.purpose}</td></tr>)}</tbody></table>
          </Section>
          <div className="grid gap-4 md:grid-cols-3">
            <Section title="Pain points"><List items={t.pain_points} /></Section>
            <Section title="Objections handled"><List items={t.objections} /></Section>
            <Section title="Selling points"><List items={t.selling_points} /><p className="mt-2"><b>Offer:</b> {t.offer}</p></Section>
          </div>
          <Section title="Pacing & style">
            <p>Avg shot: {t.pacing.avg_shot_seconds}s · Captions: {t.pacing.caption_style} · Voice: {t.pacing.voice} · Music: {t.pacing.music}</p>
          </Section>
          <Section title="Transcript">
            {t.transcript.length ? t.transcript.map((x, i) => <p key={i}><span className="text-zinc-400">{x.t}</span> {x.text}</p>) : <p className="text-zinc-500">No speech detected.</p>}
          </Section>

          <Section title="Generate a creative brief for your product">
            <form onSubmit={brief} className="grid gap-2 md:grid-cols-2">
              <input required placeholder="Product name" value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} className="rounded border px-2 py-1.5" />
              <input placeholder="Price / offer (optional)" value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} className="rounded border px-2 py-1.5" />
              <textarea required placeholder="Key benefits / USP" value={product.benefits} onChange={(e) => setProduct({ ...product, benefits: e.target.value })} className="rounded border px-2 py-1.5 md:col-span-2" />
              <input placeholder="Target audience (optional)" value={product.audience} onChange={(e) => setProduct({ ...product, audience: e.target.value })} className="rounded border px-2 py-1.5 md:col-span-2" />
              <button disabled={busy} className="rounded btn-grad py-2 font-medium disabled:opacity-50 md:col-span-2">{busy ? "Writing brief…" : "Generate brief"}</button>
              {busy && <div className="md:col-span-2"><WorkingNote stages={["Reading the winning structure", "Writing 8 hook variations", "Writing the shot-by-shot script", "Writing ad copy"]} typical={45} /></div>}
              {err && <p className="text-red-400">{err}</p>}
            </form>
          </Section>
          {briefs.map((b) => (
            <Section key={b.id} title={`Brief · ${b.product.name}`}>
              <p className="mb-2"><b>Concept:</b> {b.result.concept}</p>
              <h3 className="font-semibold">Hook variations</h3>
              <ol className="mb-2 list-decimal pl-5">{b.result.hooks.map((h, i) => <li key={i}><b>{h.text_overlay}</b> — {h.spoken} <span className="text-zinc-500">({h.visual})</span></li>)}</ol>
              <h3 className="font-semibold">Script</h3>
              <table className="mb-2 w-full text-left text-xs"><tbody>{b.result.script.map((s, i) => <tr key={i} className="border-t align-top"><td className="w-12 py-1">{s.t}</td><td>{s.shot}</td><td>{s.action}</td><td>{s.dialogue}</td><td className="text-zinc-500">{s.on_screen_text}</td></tr>)}</tbody></table>
              <p><b>CTA:</b> {b.result.cta}</p>
              <h3 className="mt-2 font-semibold">Ad copy</h3>
              {b.result.ad_copy.map((c, i) => <div key={i} className="mb-1 rounded bg-zinc-50 p-2"><b>{c.headline}</b> [{c.cta_button}]<p>{c.primary_text}</p></div>)}
              <h3 className="mt-2 font-semibold">Creator notes</h3><List items={b.result.creator_notes} />
              <button onClick={() => navigator.clipboard.writeText(JSON.stringify(b.result, null, 2))} className="mt-2 rounded border px-2 py-1 text-xs">Copy as JSON</button>
            </Section>
          ))}
        </div>
      </main>
    </>
  );
}
