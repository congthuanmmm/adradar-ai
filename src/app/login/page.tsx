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
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  useEffect(() => {
    if (session) location.replace(safeNext());
  }, [session]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const next = safeNext();
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/login?next=${encodeURIComponent(next)}` } });
    if (error) { setErr(error.message); setState("error"); } else setState("sent");
  }
  return (
    <>
      <Header />
      <main className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-2xl font-bold">Sign in to AdRadar</h1>
        <p className="mt-2 text-sm text-zinc-600">New accounts get 5 free searches and 3 AI teardowns.</p>
        {state === "sent" ? (
          <p className="mt-6 rounded-md bg-green-50 p-4 text-sm text-green-800">Check {email} for a sign-in link.</p>
        ) : (
          <form onSubmit={send} className="mt-6 space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@brand.com" className="w-full rounded-md border border-zinc-300 px-3 py-2" />
            <button disabled={state === "sending"} className="w-full rounded-md bg-indigo-600 py-2 font-medium text-white disabled:opacity-60">
              {state === "sending" ? "Sending…" : "Email me a magic link"}
            </button>
            {state === "error" && <p className="text-sm text-red-600">{err}</p>}
          </form>
        )}
      </main>
    </>
  );
}
