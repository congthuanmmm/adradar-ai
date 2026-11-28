"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { supabase } from "@/lib/supabase/client";
import { APP_NAME } from "@/lib/site";

type Me = { email: string; admin: boolean; search_credits: number; teardown_credits: number };

export function useMe(refreshKey = 0) {
  const { session, ready } = useSession();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!session) return setMe(null);
    authFetch(session.access_token, "/api/me").then(async (r) => r.ok && setMe(await r.json()));
  }, [session, refreshKey]);
  return { session, ready, me };
}

export default function Header({ refreshKey = 0, tone = "light" }: { refreshKey?: number; tone?: "light" | "dark" }) {
  const { session, me } = useMe(refreshKey);
  const dark = tone === "dark";
  const muted = dark ? "text-zinc-300 hover:text-white" : "text-zinc-600 hover:text-ink";
  return (
    <header className={dark ? "absolute inset-x-0 top-0 z-20 text-white" : "border-b border-zinc-200 bg-white"}>
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 text-sm">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
          <span className="relative flex h-3 w-3 items-center justify-center">
            <span className="absolute h-3 w-3 rounded-full border-2 border-signal" />
            <span className="h-1 w-1 rounded-full bg-signal" />
          </span>
          {APP_NAME}
        </Link>
        <nav className="flex min-w-0 gap-4 overflow-x-auto whitespace-nowrap">
          {(session ? [["/app", "Search"], ["/app/boards", "Swipe boards"], ["/app/teardowns", "Teardowns"]] : []).map(([h, l]) => (
            <Link key={h} href={h} className={`transition-colors duration-150 ${muted}`}>{l}</Link>
          ))}
          <Link href="/free-tools" className={`transition-colors duration-150 ${muted}`}>Free tools</Link>
          <Link href="/pricing" className={`transition-colors duration-150 ${session ? "hidden sm:inline" : ""} ${muted}`}>Pricing</Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {me && (
            <span className={`hidden rounded-full px-3 py-1 text-xs sm:inline ${dark ? "bg-white/10 text-zinc-200" : "bg-zinc-100 text-zinc-700"}`}>
              {me.search_credits} searches · {me.teardown_credits} teardowns
            </span>
          )}
          {me?.admin && <Link href="/admin" className={muted}>Admin</Link>}
          {session ? (
            <button className={muted} onClick={() => supabase.auth.signOut().then(() => (location.href = "/"))}>Sign out</button>
          ) : (
            <Link href="/login" className={`rounded-md px-3 py-1.5 font-medium transition-colors duration-150 ${dark ? "bg-signal text-ink hover:bg-white" : "bg-ink text-white hover:bg-ink-soft"}`}>Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
