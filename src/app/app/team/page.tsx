"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";

type Member = { userId: string; email: string; role: string; you: boolean };
type Team = { id: string; name: string; role: "owner" | "member"; inviteCode: string | null; members: Member[] };

export default function TeamPage() {
  const { session, ready } = useSession();
  const [team, setTeam] = useState<Team | null | undefined>(undefined);
  const [invite, setInvite] = useState<{ code: string; name: string } | null>(null);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const load = useCallback(async (t: string) => {
    const code = new URLSearchParams(location.search).get("invite");
    const j = await (await authFetch(t, `/api/team${code ? `?invite=${encodeURIComponent(code)}` : ""}`)).json();
    setTeam(j.team);
    setInvite(code && j.invite ? { code, name: j.invite.name } : null);
    if (code && !j.invite) setErr("This invite link is invalid or was reset.");
  }, []);
  useEffect(() => {
    if (ready && !session) location.href = `/login?mode=signup&next=${encodeURIComponent(location.pathname + location.search)}`;
    if (session) load(session.access_token);
  }, [session, ready, load]);
  const act = async (body: Record<string, unknown>, confirmText?: string) => {
    if (!session || (confirmText && !confirm(confirmText))) return;
    setErr("");
    const r = await authFetch(session.access_token, "/api/team", { method: "POST", body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setTeam(j.team);
    if (body.action === "join") { setInvite(null); history.replaceState(null, "", "/app/team"); }
  };
  const link = team?.inviteCode ? `${typeof location !== "undefined" ? location.origin : ""}/app/team?invite=${team.inviteCode}` : "";
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Team workspace</h1>
        <p className="mt-1 text-sm text-zinc-500">Share swipe boards and teardowns with up to 10 teammates. Credits stay per person.</p>
        {err && <p role="alert" className="mt-3 text-sm text-red-400">{err}</p>}
        {team === undefined && <p className="mt-6 text-sm text-zinc-500">Loading…</p>}

        {invite && !team && (
          <div className="mt-6 rounded-xl border border-cyan/40 bg-cyan/5 p-5">
            <p>You were invited to join <b>{invite.name}</b>.</p>
            <button onClick={() => act({ action: "join", code: invite.code })} className="mt-3 rounded-md btn-grad px-4 py-2 text-sm font-medium">Join team</button>
          </div>
        )}
        {invite && team && <p className="mt-4 text-sm text-amber-400">You are already in “{team.name}”. Leave it first to join “{invite.name}”.</p>}

        {team === null && !invite && (
          <form onSubmit={(e) => { e.preventDefault(); act({ action: "create", name }); }} className="mt-6 flex flex-wrap gap-2">
            <label htmlFor="team-name" className="sr-only">Team name</label>
            <input id="team-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Team name, e.g. Growth Agency" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
            <button disabled={!name.trim()} className="rounded-md btn-grad px-5 py-2 font-medium disabled:opacity-50">Create team</button>
          </form>
        )}

        {team && (
          <section className="mt-6 space-y-5">
            <div className="flex items-center gap-2"><h2 className="text-lg font-semibold">{team.name}</h2><span className="rounded bg-zinc-100 px-1.5 text-xs">{team.role}</span></div>
            {team.inviteCode && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-sm font-medium">Invite link</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input readOnly aria-label="Invite link" value={link} onFocus={(e) => e.target.select()} className="min-w-64 flex-1 rounded border px-2 py-1.5 text-xs" />
                  <button onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded border px-3 text-xs">{copied ? "Copied" : "Copy"}</button>
                  <button onClick={() => act({ action: "reset-invite" }, "Reset the link? The old link stops working.")} className="rounded border px-3 text-xs">Reset</button>
                </div>
              </div>
            )}
            <div>
              <p className="text-sm font-medium">Members ({team.members.length}/10)</p>
              <ul className="mt-2 divide-y divide-white/10 rounded-xl border border-white/10">
                {team.members.map((m) => (
                  <li key={m.userId} className="flex items-center gap-2 px-4 py-2.5 text-sm">
                    <span className="truncate">{m.email}{m.you && " (you)"}</span>
                    <span className="text-xs text-zinc-500">{m.role}</span>
                    {team.role === "owner" && !m.you && <button onClick={() => act({ action: "remove", userId: m.userId }, `Remove ${m.email}?`)} className="ml-auto text-xs text-zinc-400">Remove</button>}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm text-zinc-500">To share a board, open it and click “Share with team”. Teammates see each other&apos;s teardowns automatically.</p>
            <button onClick={() => act({ action: "leave" }, team.role === "owner" ? "Delete this team for everyone? Boards stay with their owners." : "Leave this team?")} className="text-sm text-red-400">{team.role === "owner" ? "Delete team" : "Leave team"}</button>
          </section>
        )}
      </main>
    </>
  );
}
