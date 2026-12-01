"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { authFetch, useSession } from "@/lib/hooks/useSession";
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
    if (!session || mode === "reset") return;
    if (!new URLSearchParams(location.search).has("oauth")) return location.replace(safeNext());
    authFetch(session.access_token, "/api/auth/oauth", { method: "POST" }).then(async (r) => {
      if (r.ok) return location.replace(safeNext());
      await supabase.auth.signOut();
      setErr("Google sign-in could not be completed. Please try again.");
    });
  }, [session, mode]);
  async function google() {
    setErr("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/login?oauth=1&next=${encodeURIComponent(safeNext())}` } });
    if (error) setErr(error.message);
  }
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
    <button type="button" onClick={() => { setMode(m); setErr(""); }} className={`flex-1 rounded-md py-1.5 text-sm font-medium ${mode === m ? "bg-surface shadow-sm" : "text-zinc-500"}`}>
      {label}
    </button>
  );
  const title = { signin: "Sign in to ViralOwl", signup: "Create your ViralOwl account", forgot: "Reset your password", reset: "Set a new password" }[mode];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-zinc-600">{mode === "reset" ? "Choose a new password for your account." : "New accounts get 3 free searches and 2 AI teardowns."}</p>
        {mode !== "reset" && (
          <div className="mt-6 flex gap-1 rounded-lg bg-zinc-100 p-1">
            {tab("signin", "Sign in")}
            {tab("signup", "Create account")}
          </div>
        )}
        {(mode === "signin" || mode === "signup") && (
          <>
            <button type="button" onClick={google} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300 bg-surface py-2 text-sm font-medium">
              <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Continue with Google
            </button>
            <div className="mt-4 flex items-center gap-3 text-xs text-zinc-500"><span className="h-px flex-1 bg-zinc-200" />or with email<span className="h-px flex-1 bg-zinc-200" /></div>
          </>
        )}
        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode !== "reset" && <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@brand.com" className="w-full rounded-md border border-zinc-300 px-3 py-2" />}
          {mode !== "forgot" && <input type="password" required minLength={mode === "signin" ? undefined : 8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signin" ? "Password" : "Password (8+ characters)"} className="w-full rounded-md border border-zinc-300 px-3 py-2" />}
          <button disabled={busy} className="w-full rounded-md btn-grad py-2 font-medium disabled:opacity-60">
            {busy ? "Please wait…" : { signin: "Sign in", signup: "Create account", forgot: "Email me a reset link", reset: "Save password" }[mode]}
          </button>
          {err && <p className="text-sm text-red-400">{err}</p>}
          {info && <p className="text-sm text-green-400">{info}</p>}
          {mode !== "signup" && !(mode === "reset" && session) && (
            <button type="button" onClick={() => { setMode(mode === "signin" ? "forgot" : mode === "reset" ? "forgot" : "signin"); setErr(""); setInfo(""); }} className="text-sm text-ink">
              {{ signin: "Forgot password?", forgot: "Back to sign in", reset: "Link expired? Send a new one" }[mode]}
            </button>
          )}
        </form>
      </main>
    </>
  );
}
