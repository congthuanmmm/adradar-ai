"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";

type Board = { id: string; name: string; share_slug: string | null; team_id: string | null; mine: boolean; board_items: { count: number }[] };

export default function Boards() {
  const { session, ready } = useSession();
  const [boards, setBoards] = useState<Board[]>([]);
  const [name, setName] = useState("");
  const load = (t: string) => authFetch(t, "/api/boards").then(async (r) => setBoards((await r.json()).boards ?? []));
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/boards";
    if (session) load(session.access_token);
  }, [session, ready]);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    await authFetch(session.access_token, "/api/boards", { method: "POST", body: JSON.stringify({ name }) });
    setName("");
    load(session.access_token);
  }
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="mb-4 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Swipe boards</h1>
        <form onSubmit={create} className="mb-4 flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New board, e.g. Car accessories – hooks" className="flex-1 rounded border px-3 py-2 text-sm" />
          <button disabled={!name} className="rounded btn-grad px-4 text-sm disabled:opacity-50">Create</button>
        </form>
        <div className="grid gap-3 sm:grid-cols-3">
          {boards.map((b) => (
            <Link key={b.id} href={`/app/boards/${b.id}`} className="rounded-lg border border-zinc-200 bg-surface p-4 transition-colors duration-150 hover:border-cyan/50">
              <div className="font-medium">{b.name}</div>
              <div className="text-xs text-zinc-500">{b.board_items?.[0]?.count ?? 0} items{b.share_slug ? " · public link" : ""}{b.team_id ? (b.mine ? " · team" : " · from teammate") : ""}</div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
