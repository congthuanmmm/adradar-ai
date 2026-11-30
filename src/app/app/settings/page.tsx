"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { ago } from "@/components/format";
import { SITE_URL } from "@/lib/site";

type App = { client_id: string; name: string; connected_at: string; last_used_at: string | null };
type Key = { id: string; name: string; prefix: string; created_at: string; last_used_at: string | null };

export default function Settings() {
  const { session, ready } = useSession();
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [err, setErr] = useState("");
  const [apps, setApps] = useState<App[]>([]);
  const load = useCallback((t: string) => {
    authFetch(t, "/api/keys").then(async (r) => setKeys((await r.json()).keys ?? []));
    authFetch(t, "/api/oauth/connections").then(async (r) => setApps((await r.json()).apps ?? []));
  }, []);
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/settings";
    if (session) load(session.access_token);
  }, [session, ready, load]);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setErr("");
    const r = await authFetch(session.access_token, "/api/keys", { method: "POST", body: JSON.stringify({ name }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setSecret(j.secret); setName(""); load(session.access_token);
  }
  async function revoke(id: string) {
    if (!session || !confirm("Revoke this key? Apps using it stop working immediately.")) return;
    await removeAccess(session.access_token, `/api/keys?id=${id}`, "Could not revoke the key. Try again.");
  }
  async function disconnect(id: string) {
    if (!session || !confirm("Disconnect this app? It loses access to your ViralOwl account.")) return;
    await removeAccess(session.access_token, `/api/oauth/connections?client_id=${encodeURIComponent(id)}`, "Could not disconnect the app. Try again.");
  }
  async function removeAccess(token: string, url: string, message: string) {
    setErr("");
    try {
      const r = await authFetch(token, url, { method: "DELETE" });
      if (!r.ok) throw new Error(message);
      load(token);
    } catch {
      setErr(message);
    }
  }
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">API & MCP keys</h1>
        <p className="mt-1 text-sm text-zinc-500">Use ViralOwl from Claude, ChatGPT, Cursor or your own scripts. Calls use the same credits as the app. <Link href="/developers" className="text-cyan underline">Read the docs</Link></p>
        <form onSubmit={create} className="mt-4 flex flex-wrap gap-2">
          <label htmlFor="key-name" className="sr-only">Key name</label>
          <input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name, e.g. Claude Desktop" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
          <button className="rounded-md btn-grad px-5 py-2 font-medium">Create key</button>
        </form>
        {err && <p role="alert" className="mt-2 text-sm text-red-400">{err}</p>}
        {secret && (
          <div role="status" className="mt-4 rounded-xl border border-cyan/40 bg-cyan/5 p-4 text-sm">
            <p className="font-medium">Copy your key now. It will not be shown again.</p>
            <div className="mt-2 flex gap-2">
              <input readOnly aria-label="New API key" value={secret} onFocus={(e) => e.target.select()} className="flex-1 rounded border px-2 py-1.5 font-mono text-xs" />
              <button onClick={() => navigator.clipboard.writeText(secret)} className="rounded border px-3 text-xs">Copy</button>
            </div>
          </div>
        )}
        <ul className="mt-6 divide-y divide-white/10 rounded-xl border border-white/10">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
              <span className="font-medium">{k.name}</span>
              <code className="text-xs text-zinc-500">{k.prefix}…</code>
              <span className="text-xs text-zinc-500">created {ago(k.created_at)} · {k.last_used_at ? `used ${ago(k.last_used_at)}` : "never used"}</span>
              <button onClick={() => revoke(k.id)} className="ml-auto text-xs text-red-400">Revoke</button>
            </li>
          ))}
          {keys.length === 0 && <li className="px-4 py-3 text-sm text-zinc-500">No keys yet.</li>}
        </ul>

        <h2 className="mt-10 text-lg font-semibold">Connected apps</h2>
        <p className="mt-1 text-sm text-zinc-500">ChatGPT and Claude connect with one click (OAuth), no key needed. Add <code className="text-cyan">{SITE_URL}/api/mcp</code> as a connector and approve the sign-in.</p>
        <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">
          {apps.map((a) => (
            <li key={a.client_id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
              <span className="font-medium">{a.name}</span>
              <span className="text-xs text-zinc-500">connected {ago(a.connected_at)} · {a.last_used_at ? `used ${ago(a.last_used_at)}` : "never used"}</span>
              <button onClick={() => disconnect(a.client_id)} className="ml-auto text-xs text-red-400">Disconnect</button>
            </li>
          ))}
          {apps.length === 0 && <li className="px-4 py-3 text-sm text-zinc-500">No connected apps yet.</li>}
        </ul>
      </main>
    </>
  );
}
