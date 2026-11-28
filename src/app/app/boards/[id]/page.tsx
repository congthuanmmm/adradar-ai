"use client";

import { use, useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { FlatData, Item } from "@/lib/types";
import { fmt } from "@/components/format";

type Row = { item_id: string; tags: string[]; thumbUrl: string | null; videoUrl: string | null; items: Item };

export default function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready } = useSession();
  const [board, setBoard] = useState<{ name: string; share_slug: string | null } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [tag, setTag] = useState("");
  const load = useCallback(async (t: string) => {
    const j = await (await authFetch(t, `/api/boards/${id}`)).json();
    setBoard(j.board); setRows(j.items ?? []);
  }, [id]);
  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/boards/${id}`;
    if (session) load(session.access_token);
  }, [session, ready, id, load]);
  if (!session || !board) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  const token = session.access_token;
  const share = async (enabled: boolean) => {
    const j = await (await authFetch(token, `/api/boards/${id}/share`, { method: "POST", body: JSON.stringify({ enabled }) })).json();
    setBoard({ ...board, share_slug: j.share_slug });
  };
  const remove = async (itemId: string) => {
    await authFetch(token, `/api/boards/${id}/items?itemId=${itemId}`, { method: "DELETE" });
    load(token);
  };
  const tags = [...new Set(rows.flatMap((r) => r.tags))];
  const shown = tag ? rows.filter((r) => r.tags.includes(tag)) : rows;
  const shareUrl = board.share_slug ? `${location.origin}/share/${board.share_slug}` : "";
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold">{board.name}</h1>
          {board.share_slug ? (
            <>
              <input readOnly value={shareUrl} className="w-80 rounded border px-2 py-1 text-xs" onFocus={(e) => e.target.select()} />
              <button onClick={() => share(false)} className="text-xs text-red-600">Disable link</button>
            </>
          ) : (
            <button onClick={() => share(true)} className="rounded border px-3 py-1 text-xs">Create share link</button>
          )}
        </div>
        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1 text-xs">
            <button onClick={() => setTag("")} className={`rounded px-2 py-0.5 ${!tag ? "bg-indigo-600 text-white" : "bg-zinc-100"}`}>All</button>
            {tags.map((t) => <button key={t} onClick={() => setTag(t)} className={`rounded px-2 py-0.5 ${tag === t ? "bg-indigo-600 text-white" : "bg-zinc-100"}`}>{t}</button>)}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((r) => {
            const d = r.items.data as FlatData;
            return (
              <div key={r.item_id} className="overflow-hidden rounded-lg border border-zinc-200 bg-white text-sm">
                {r.videoUrl ? (
                  <video src={r.videoUrl} controls preload="none" poster={r.thumbUrl ?? d.thumbnail} className="aspect-[9/12] w-full bg-black object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.thumbUrl ?? d.thumbnail} alt="" className="aspect-[9/12] w-full object-cover" referrerPolicy="no-referrer" />
                )}
                <div className="space-y-1 p-2">
                  <p className="line-clamp-2">{d.title || d.body || d.pageName}</p>
                  <p className="text-xs text-zinc-500">{r.items.platform === "meta" ? `${d.daysRunning}d running` : `${fmt(d.views)} views`}</p>
                  <div className="flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="rounded bg-zinc-100 px-1.5 text-xs">{t}</span>)}</div>
                  <div className="flex justify-between text-xs">
                    <a href={d.libraryUrl ?? d.url} target="_blank" rel="noreferrer" className="text-indigo-600">Source</a>
                    <button onClick={() => remove(r.item_id)} className="text-zinc-400">Remove</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {rows.length === 0 && <p className="text-sm text-zinc-500">Empty board. Save items from search results.</p>}
      </main>
    </>
  );
}
