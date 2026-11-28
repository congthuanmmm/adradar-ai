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
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "reset">("signin");
  const [info, setInfo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => e === "PASSWORD_RECOVERY" && setMode("reset"));
    const q = new URLSearchParams(location.search);
    if (q.has("reset")) setMode("reset");
    else if (q.get("mode") === "signup") setMode("signup");
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (session && mode !== "reset") location.replace(safeNext());
  }, [session, mode]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/login?reset=1&next=${encodeURIComponent(safeNext())}` });
        if (error) throw new Error(error.message);
        setInfo(`If ${email} has an account, a reset link is on its way.`);
        return;
      }
      if (mode === "reset") {
        if (!session) throw new Error("Open the reset link from your email again.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw new Error(error.message);
        location.replace(safeNext());
        return;
      }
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
  const title = { signin: "Sign in to AdRadar", signup: "Create your AdRadar account", forgot: "Reset your password", reset: "Set a new password" }[mode];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-zinc-600">New accounts get 3 free searches and 2 AI teardowns.</p>
        <div className="mt-6 flex gap-1 rounded-lg bg-zinc-100 p-1">
          {tab("signin", "Sign in")}
          {tab("signup", "Create account")}
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@brand.com" className="w-full rounded-md border border-zinc-300 px-3 py-2" />
          {mode !== "forgot" && <input type="password" required minLength={mode === "signin" ? undefined : 8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signin" ? "Password" : "Password (8+ characters)"} className="w-full rounded-md border border-zinc-300 px-3 py-2" />}
          <button disabled={busy} className="w-full rounded-md bg-indigo-600 py-2 font-medium text-white disabled:opacity-60">
            {busy ? "Please wait…" : { signin: "Sign in", signup: "Create account", forgot: "Email me a reset link", reset: "Save password" }[mode]}
          </button>
          {err && <p className="text-sm text-red-600">{err}</p>}
          {info && <p className="text-sm text-green-700">{info}</p>}
          {(mode === "signin" || mode === "forgot") && (
            <button type="button" onClick={() => { setMode(mode === "signin" ? "forgot" : "signin"); setErr(""); setInfo(""); }} className="text-sm text-indigo-600">
              {mode === "signin" ? "Forgot password?" : "Back to sign in"}
            </button>
          )}
        </form>
      </main>
    </>
  );
}
