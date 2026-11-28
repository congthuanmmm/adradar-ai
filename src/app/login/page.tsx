"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/hooks/useSession";
import Header from "@/components/Header";

function safeNext() {
  const n = new URLSearchParams(location.search).get("next");
  if (!n?.startsWith("/")) return "/app";
  const u = new URL(n, location.origin);
  return u.origin === location.origin ? u.pathname + u.search + u.hash : "/app";
}

export default function Login() {
  const { session } = useSession();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (session) location.replace(safeNext());
  }, [session]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      if (mode === "signup") {
        const r = await fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          if (r.status === 409) setMode("signin");
          throw new Error(d.error ?? "Could not create account");
        }
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const tab = (m: typeof mode, label: string) => (
    <button type="button" onClick={() => { setMode(m); setErr(""); }} className={`flex-1 rounded-md py-1.5 text-sm font-medium ${mode === m ? "bg-white shadow-sm" : "text-zinc-500"}`}>
      {label}
    </button>
  );
  return (
    <>
      <Header />
      <main className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-2xl font-bold">{mode === "signin" ? "Sign in to AdRadar" : "Create your AdRadar account"}</h1>
        <p className="mt-2 text-sm text-zinc-600">New accounts get 3 free searches and 2 AI teardowns.</p>
        <div className="mt-6 flex gap-1 rounded-lg bg-zinc-100 p-1">
          {tab("signin", "Sign in")}
          {tab("signup", "Create account")}
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@brand.com" className="w-full rounded-md border border-zinc-300 px-3 py-2" />
          <input type="password" required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"} className="w-full rounded-md border border-zinc-300 px-3 py-2" />
          <button disabled={busy} className="w-full rounded-md bg-indigo-600 py-2 font-medium text-white disabled:opacity-60">
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
          {err && <p className="text-sm text-red-600">{err}</p>}
        </form>
      </main>
    </>
  );
}
