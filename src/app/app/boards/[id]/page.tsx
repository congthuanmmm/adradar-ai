"use client";

import { use, useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { FlatData, Item } from "@/lib/types";
import { fmt } from "@/components/format";

type Row = { item_id: string; tags: string[]; thumbUrl: string | null; videoUrl: string | null; items: Item };
type Board = { name: string; share_slug: string | null; team_id: string | null; mine: boolean };
type Pattern = {
  id: string;
  created_at: string;
  item_ids: string[];
  data: {
    summary: string;
    common_hooks: { pattern: string; examples: string[] }[];
    angles: { name: string; share: string; why: string }[];
    pacing: string;
    formula: string;
    differences: string[];
    briefs: { title: string; hook: string; outline: string[] }[];
  };
};

export default function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, ready } = useSession();
  const [board, setBoard] = useState<Board | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [tag, setTag] = useState("");
  const [torn, setTorn] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(async (t: string) => {
    const [b, td, pt] = await Promise.all([
      authFetch(t, `/api/boards/${id}`).then((r) => r.json()),
      authFetch(t, `/api/teardown?board=${id}`).then((r) => r.json()),
      authFetch(t, `/api/patterns?boardId=${id}`).then((r) => r.json()),
    ]);
    setBoard(b.board); setRows(b.items ?? []);
    setTorn(new Set((td.teardowns ?? []).map((x: { item_id: string }) => x.item_id)));
    setPatterns(pt.patterns ?? []);
  }, [id]);
  useEffect(() => {
    if (ready && !session) location.href = `/login?next=/app/boards/${id}`;
    if (session) load(session.access_token);
  }, [session, ready, id, load]);
  if (!session || !board) return (<><Header /><main className="p-8 text-sm text-zinc-500">Loading…</main></>);
  const token = session.access_token;
  const share = async (enabled: boolean) => {
    setMsg("");
    try {
      const r = await authFetch(token, `/api/boards/${id}/share`, { method: "POST", body: JSON.stringify({ enabled }) });
      if (!r.ok) throw new Error("Public link update failed");
      const { share_slug } = await r.json();
      setBoard((b) => b && { ...b, share_slug });
    } catch {
      setMsg("Could not update the public link. Try again.");
    }
  };
  const teamShare = async (shared: boolean) => {
    const r = await authFetch(token, `/api/boards/${id}`, { method: "PATCH", body: JSON.stringify({ shared }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    setBoard({ ...board, team_id: j.board.team_id });
  };
  const exportCsv = async () => {
    setBusy("csv");
    const r = await authFetch(token, `/api/boards/${id}/export`);
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: `viralowl-${board.name.replace(/[^\w-]+/g, "-")}.csv` });
    a.click(); URL.revokeObjectURL(url); setBusy("");
  };
  const remove = async (itemId: string) => {
    await authFetch(token, `/api/boards/${id}/items?itemId=${itemId}`, { method: "DELETE" });
    setPicked((s) => { const n = new Set(s); n.delete(itemId); return n; });
    load(token);
  };
  const toggle = (itemId: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(itemId)) n.delete(itemId); else if (n.size < 10) n.add(itemId);
    return n;
  });
  const synthesize = async () => {
    setBusy("pattern"); setMsg("");
    const r = await authFetch(token, "/api/patterns", { method: "POST", body: JSON.stringify({ boardId: id, itemIds: [...picked] }) });
    const j = await r.json();
    setBusy("");
    if (!r.ok) return setMsg(j.error);
    setPatterns((p) => [j.pattern, ...p]); setPicked(new Set());
    setTimeout(() => document.getElementById(`p-${j.pattern.id}`)?.scrollIntoView({ behavior: "smooth" }), 50);
  };
  const tags = [...new Set(rows.flatMap((r) => r.tags))];
  const shown = tag ? rows.filter((r) => r.tags.includes(tag)) : rows;
  const shareUrl = board.share_slug ? `${location.origin}/share/${board.share_slug}` : "";
  const tornCount = rows.filter((r) => torn.has(r.item_id)).length;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold">{board.name}</h1>
          {board.team_id && <span className="rounded-full bg-violet/20 px-2 py-0.5 text-xs">Team board</span>}
          {board.mine && (board.share_slug ? (
            <>
              <input readOnly aria-label="Public share link" value={shareUrl} className="w-80 max-w-full rounded border px-2 py-1 text-xs" onFocus={(e) => e.target.select()} />
              <button onClick={() => share(false)} className="text-xs text-red-400">Disable link</button>
            </>
          ) : (
            <button onClick={() => share(true)} className="rounded border px-3 py-1 text-xs">Create share link</button>
          ))}
          {board.mine && <button onClick={() => teamShare(!board.team_id)} className="rounded border px-3 py-1 text-xs">{board.team_id ? "Stop sharing with team" : "Share with team"}</button>}
          <button onClick={exportCsv} disabled={busy === "csv" || !rows.length} className="rounded border px-3 py-1 text-xs disabled:opacity-50">{busy === "csv" ? "Exporting…" : "Export CSV"}</button>
        </div>
        {msg && <p role="alert" className="mb-3 text-sm text-amber-400">{msg}{msg.includes("team") && <> · <a href="/app/team" className="underline">Team settings</a></>}</p>}

        {tornCount >= 3 && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
            <span><b>Find the pattern:</b> select 3–10 torn-down videos to extract shared hooks, angles and 3 new brief ideas (1 teardown credit).</span>
            <button onClick={synthesize} disabled={picked.size < 3 || busy === "pattern"} className="ml-auto rounded-md btn-grad px-4 py-1.5 text-xs font-medium disabled:opacity-50">
              {busy === "pattern" ? "Analyzing…" : `Analyze ${picked.size || ""} selected`}
            </button>
          </div>
        )}
        {tornCount > 0 && tornCount < 3 && <p className="mb-4 text-xs text-zinc-500">Tear down {3 - tornCount} more video{3 - tornCount > 1 ? "s" : ""} on this board to unlock pattern analysis.</p>}

        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1 text-xs">
            <button onClick={() => setTag("")} className={`rounded px-2 py-0.5 ${!tag ? "btn-grad" : "bg-zinc-100"}`}>All</button>
            {tags.map((t) => <button key={t} onClick={() => setTag(t)} className={`rounded px-2 py-0.5 ${tag === t ? "btn-grad" : "bg-zinc-100"}`}>{t}</button>)}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((r) => {
            const d = r.items.data as FlatData;
            const can = torn.has(r.item_id);
            return (
              <div key={r.item_id} className={`overflow-hidden rounded-lg border bg-surface text-sm ${picked.has(r.item_id) ? "border-cyan" : "border-zinc-200"}`}>
                {r.videoUrl ? (
                  <video src={r.videoUrl} controls preload="none" poster={r.thumbUrl ?? d.thumbnail} className="aspect-[9/12] w-full bg-black object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.thumbUrl ?? d.thumbnail} alt="" className="aspect-[9/12] w-full object-cover" referrerPolicy="no-referrer" />
                )}
                <div className="space-y-1 p-2">
                  <p className="line-clamp-2">{d.title || d.body || d.pageName}</p>
                  <p className="text-xs text-zinc-500">{r.items.platform === "meta" ? `${d.daysRunning}d running` : `${fmt(d.views ?? 0)} views`}</p>
                  <div className="flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="rounded bg-zinc-100 px-1.5 text-xs">{t}</span>)}</div>
                  {can && tornCount >= 3 && (
                    <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={picked.has(r.item_id)} onChange={() => toggle(r.item_id)} /> Include in pattern</label>
                  )}
                  <div className="flex justify-between text-xs">
                    <a href={d.libraryUrl ?? d.url} target="_blank" rel="noreferrer" className="text-ink">Source</a>
                    <button onClick={() => remove(r.item_id)} className="text-zinc-400">Remove</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {rows.length === 0 && <p className="text-sm text-zinc-500">Empty board. Save items from search results.</p>}

        {patterns.map((p) => (
          <section key={p.id} id={`p-${p.id}`} className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs text-zinc-500">Pattern from {p.item_ids.length} videos · {new Date(p.created_at).toLocaleDateString()}</p>
            <h2 className="mt-1 text-lg font-semibold">{p.data.summary}</h2>
            <p className="mt-3 rounded-lg bg-cyan/10 p-3 text-sm"><b>Formula:</b> {p.data.formula}</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <div>
                <h3 className="font-semibold">Shared hooks</h3>
                <ul className="mt-2 space-y-2 text-sm">{p.data.common_hooks.map((h) => <li key={h.pattern}><b>{h.pattern}</b><span className="text-zinc-500"> · {h.examples.join(", ")}</span></li>)}</ul>
              </div>
              <div>
                <h3 className="font-semibold">Angles</h3>
                <ul className="mt-2 space-y-2 text-sm">{p.data.angles.map((a) => <li key={a.name}><b>{a.name}</b> <span className="text-zinc-500">({a.share})</span> · {a.why}</li>)}</ul>
                <h3 className="mt-4 font-semibold">Pacing</h3>
                <p className="mt-1 text-sm">{p.data.pacing}</p>
              </div>
            </div>
            <h3 className="mt-5 font-semibold">3 new brief ideas</h3>
            <div className="mt-2 grid gap-3 md:grid-cols-3">
              {p.data.briefs.map((b) => (
                <div key={b.title} className="rounded-xl border border-white/10 p-3 text-sm">
                  <p className="font-medium">{b.title}</p>
                  <p className="mt-1 text-cyan">“{b.hook}”</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-zinc-600">{b.outline.map((o) => <li key={o}>{o}</li>)}</ol>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
