"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";

const KEYS = ["client_id", "redirect_uri", "response_type", "state", "scope", "code_challenge", "code_challenge_method"] as const;

export default function Authorize() {
  const { session, ready } = useSession();
  const [client, setClient] = useState<{ name: string; host: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    const q = new URLSearchParams(location.search);
    fetch(`/api/oauth/approve?client_id=${encodeURIComponent(q.get("client_id") ?? "")}&redirect_uri=${encodeURIComponent(q.get("redirect_uri") ?? "")}`)
      .then(async (r) => {
        const d = await r.json();
        if (r.ok) setClient(d);
        else setErr(d.error ?? "This connection link is not valid.");
      })
      .catch(() => setErr("Could not load this connection request."));
  }, [ready, session]);

  async function decide(decision: "allow" | "deny") {
    if (!session) return;
    setBusy(true);
    const q = new URLSearchParams(location.search);
    const body = Object.fromEntries(KEYS.map((k) => [k, q.get(k) ?? undefined]));
    const r = await authFetch(session.access_token, "/api/oauth/approve", { method: "POST", body: JSON.stringify({ ...body, decision }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.redirect) location.href = d.redirect;
    else {
      setErr(d.error ?? "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          {err ? (
            <>
              <h1 className="text-xl font-bold">Connection failed</h1>
              <p className="mt-2 text-sm text-zinc-400">{err}</p>
            </>
          ) : !client ? (
            <p className="text-sm text-zinc-400">Loading…</p>
          ) : (
            <>
              <h1 className="text-xl font-bold">Connect {client.name} to ViralOwl</h1>
              <p className="mt-2 text-sm text-zinc-400">
                Signed in as <span className="text-zinc-200">{session?.user.email}</span>. {client.name} ({client.host}) will be able to:
              </p>
              <ul className="mt-4 space-y-2 text-sm text-zinc-300">
                <li>• Search ads and viral videos (uses your search credits)</li>
                <li>• Run AI teardowns and landing page analyses (uses teardown credits) and write creative briefs</li>
                <li>• Read saved teardowns, create private boards, and save items to boards you can edit</li>
                <li>• Read your watchlist and add competitors to it</li>
              </ul>
              <p className="mt-4 text-xs text-zinc-500">You can disconnect any time in Settings → Connected apps.</p>
              <div className="mt-6 flex gap-3">
                <button disabled={busy} onClick={() => decide("deny")} className="flex-1 rounded-lg border border-white/15 px-4 py-2 text-sm">Cancel</button>
                <button disabled={busy} onClick={() => decide("allow")} className="btn-grad flex-1 rounded-lg px-4 py-2 text-sm font-semibold">{busy ? "Connecting…" : "Allow"}</button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
