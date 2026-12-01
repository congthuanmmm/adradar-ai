"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import Header, { useMe } from "@/components/Header";
import ItemCard from "@/components/ItemCard";
import SaveDialog from "@/components/SaveDialog";
import WorkingNote from "@/components/WorkingNote";
import AudienceBar from "@/components/AudienceBar";
import { authFetch } from "@/lib/hooks/useSession";
import { isPaidPlan } from "@/lib/plan";
import { pagesRunningMap, viewsPerDay } from "@/lib/scaling";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";

type Search = { id: string; query: string; country: string; keywords: string[]; created_at: string; note: string | null; tags: string[] };
type Insight = { id: string; platforms: string[]; comment_count: number; result: { summary: string }; created_at: string };

export default function LibraryEntry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready, me } = useMe();
  const [search, setSearch] = useState<Search | null>(null);
  const [items, setItems] = useState<Partial<Record<Platform, Item[]>>>({});
  const [insights, setInsights] = useState<Insight[]>([]);
  const [err, setErr] = useState<{ text: string; upgrade?: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [tags, setTags] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/library/${id}`;
    if (!session) return;
    authFetch(session.access_token, `/api/library?id=${id}`).then(async (r) => {
      const j = await r.json();
      if (!r.ok) return setErr({ text: j.error ?? "Search not found", upgrade: j.code === "PAID_ONLY" });
      setSearch(j.search); setItems(j.items ?? {});
      setNote(j.search.note ?? ""); setTags((j.search.tags ?? []).join(", "));
    });
    authFetch(session.access_token, `/api/insights?search=${id}`).then(async (r) => r.ok && setInsights((await r.json()).insights ?? []));
  }, [session, ready, id]);

  const viral = useMemo(() => [...(items.tiktok ?? []), ...(items.youtube ?? []), ...(items.reels ?? []), ...(items.facebook ?? [])].sort((a, b) => viewsPerDay(b.data as VideoData) - viewsPerDay(a.data as VideoData)), [items]);
  const ads = useMemo(() => [...(items.meta ?? [])].sort((a, b) => (b.data as AdData).daysRunning - (a.data as AdData).daysRunning), [items]);
  const pages = useMemo(() => pagesRunningMap((items.meta ?? []).map((i) => i.data as AdData)), [items.meta]);

  async function saveMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    const r = await authFetch(session.access_token, "/api/library", { method: "PATCH", body: JSON.stringify({ id, note, tags: tags.split(",") }) });
    if (r.ok) { const j = await r.json(); setTags((j.tags ?? []).join(", ")); setSaved("Saved"); setTimeout(() => setSaved(""), 1500); }
  }
  async function remove() {
    if (!session || !confirm("Remove this search from your library?")) return;
    const r = await authFetch(session.access_token, `/api/library?id=${id}`, { method: "DELETE" });
    if (r.ok) location.href = "/app/library";
  }
  async function teardown(item: Item) {
    if (!session) return;
    setBusy(item.id);
    const r = await authFetch(session.access_token, "/api/teardown", { method: "POST", body: JSON.stringify({ itemId: item.id }) });
    const j = await r.json();
    setBusy(null);
    if (r.ok) location.href = `/app/teardowns/${j.id}`;
    else alert(j.error);
  }

  if (err) return (<><Header /><main className="mx-auto max-w-5xl p-8 text-sm text-zinc-500">{err.text} {err.upgrade && <Link href="/pricing" className="underline">See plans</Link>} · <Link href="/app/library" className="underline">Back to Library</Link></main></>);
  if (!search) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  const grid = (list: Item[]) => (
    <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {list.map((i) => <ItemCard key={i.id} item={i} pagesRunning={pages.get((i.data as AdData).externalId)} busy={busy === i.id} onTeardown={() => teardown(i)} onSave={() => setSaving(i.id)} />)}
    </div>
  );
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
        <Link href="/app/library" className="text-xs text-zinc-500 hover:text-ink">← Library</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">{search.query}</h1>
            <p className="mt-1 text-xs text-zinc-500">{search.country} · saved {new Date(search.created_at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}{search.keywords?.length ? ` · related: ${search.keywords.join(", ")}` : ""}</p>
          </div>
          <div className="flex gap-2 text-sm">
            <Link href={`/app?q=${encodeURIComponent(search.query)}&country=${encodeURIComponent(search.country)}`} className="rounded-full border border-white/10 px-3 py-1.5 hover:border-cyan/60">Search again</Link>
            <button type="button" onClick={remove} className="rounded-full border border-white/10 px-3 py-1.5 text-zinc-500 hover:border-red-400/60 hover:text-red-300">Remove</button>
          </div>
        </div>
        <form onSubmit={saveMeta} className="mt-4 grid gap-2 rounded-2xl border border-zinc-200 bg-surface p-3 text-sm md:grid-cols-[1fr_220px_auto]">
          <label><span className="sr-only">Note</span><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={1} maxLength={2000} placeholder="Note: what stood out, what to test next" className="w-full resize-y rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-cyan/60" /></label>
          <label><span className="sr-only">Tags</span><input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated" className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-cyan/60" /></label>
          <button className="rounded-lg border border-white/10 px-4 py-2 hover:border-cyan/60">{saved || "Save"}</button>
        </form>
        {session && <AudienceBar token={session.access_token} items={items} paid={isPaidPlan(me?.plan) || !!me?.admin} searchId={search.id} query={search.query} />}
        {insights.length > 0 && (
          <section className="mt-4 space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Audience insights</h2>
            {insights.map((x) => (
              <Link key={x.id} href={`/app/insights/${x.id}`} className="block rounded-lg border border-zinc-200 bg-surface p-3 text-sm hover:border-cyan/50">
                <span className="font-medium">{x.platforms.join(", ")}</span> <span className="text-zinc-500">· {x.comment_count} comments</span>
                <p className="line-clamp-2 text-zinc-600">{x.result.summary}</p>
              </Link>
            ))}
          </section>
        )}
        {viral.length > 0 && <section className="mt-6"><h2 className="font-display text-lg font-semibold">Viral videos ({viral.length})</h2>{grid(viral)}</section>}
        {ads.length > 0 && <section className="mt-6"><h2 className="font-display text-lg font-semibold">Meta ads ({ads.length})</h2>{grid(ads)}</section>}
        {(items.tiktok_ads?.length ?? 0) > 0 && <section className="mt-6"><h2 className="font-display text-lg font-semibold">TikTok ads ({items.tiktok_ads!.length})</h2>{grid(items.tiktok_ads!)}</section>}
        {!viral.length && !ads.length && !items.tiktok_ads?.length && <p className="mt-6 text-sm text-zinc-500">No results were saved for this search.</p>}
        {busy && <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md shadow-2xl"><WorkingNote stages={["Downloading the video", "Watching the first 3 seconds", "Transcribing and mapping the storyboard", "Scoring the hook and writing rewrites"]} typical={50} /></div>}
        {saving && session && <SaveDialog token={session.access_token} itemId={saving} onClose={() => setSaving(null)} />}
      </main>
    </>
  );
}
