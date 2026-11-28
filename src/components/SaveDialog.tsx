"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/hooks/useSession";

type Board = { id: string; name: string };

export default function SaveDialog({ token, itemId, onClose }: { token: string; itemId: string; onClose: () => void }) {
  const [boards, setBoards] = useState<Board[]>([]);
  const [name, setName] = useState("");
  const [tags, setTags] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    authFetch(token, "/api/boards").then(async (r) => setBoards((await r.json()).boards ?? []));
  }, [token]);
  async function save(boardId: string) {
    const r = await authFetch(token, `/api/boards/${boardId}/items`, { method: "POST", body: JSON.stringify({ itemId, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }) });
    setMsg(r.ok ? "Saved ✓" : (await r.json()).error);
    if (r.ok) setTimeout(onClose, 700);
  }
  async function create() {
    const r = await authFetch(token, "/api/boards", { method: "POST", body: JSON.stringify({ name }) });
    const j = await r.json();
    if (r.ok) await save(j.board.id);
    else setMsg(j.error);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="w-80 rounded-lg bg-white p-4 text-sm" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-2 font-semibold">Save to swipe board</h3>
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags: hook, ugc, before-after" className="mb-3 w-full rounded border px-2 py-1" />
        <div className="max-h-48 space-y-1 overflow-auto">
          {boards.map((b) => (
            <button key={b.id} onClick={() => save(b.id)} className="block w-full rounded px-2 py-1.5 text-left hover:bg-zinc-100">{b.name}</button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New board name" className="flex-1 rounded border px-2 py-1" />
          <button onClick={create} disabled={!name} className="rounded bg-indigo-600 px-2 text-white disabled:opacity-50">Create</button>
        </div>
        {msg && <p className="mt-2 text-xs">{msg}</p>}
      </div>
    </div>
  );
}
