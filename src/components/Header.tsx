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

export default function Header({ refreshKey = 0 }: { refreshKey?: number }) {
  const { session, me } = useMe(refreshKey);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const muted = "text-zinc-600 transition-colors duration-150 hover:text-ink";
  return (
    <header
      className={`sticky top-0 z-30 border-b transition-[background-color,border-color,padding] duration-300 ${
        scrolled ? "border-white/10 bg-[rgba(7,7,12,0.72)] backdrop-blur-xl" : "border-transparent bg-transparent"
      }`}
    >
      <div className={`mx-auto flex max-w-7xl items-center gap-6 px-4 text-sm transition-[padding] duration-300 ${scrolled ? "py-3" : "py-5"}`}>
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
          <span className="relative flex h-3 w-3 items-center justify-center">
            <span className="absolute h-3 w-3 rounded-full bg-gradient-to-br from-cyan to-violet blur-[3px]" />
            <span className="h-2 w-2 rounded-full bg-gradient-to-br from-cyan to-violet" />
          </span>
          {APP_NAME}
        </Link>
        <nav className="flex min-w-0 gap-4 overflow-x-auto whitespace-nowrap">
          {(session ? [["/app", "Search"], ["/app/boards", "Swipe boards"], ["/app/teardowns", "Teardowns"]] : []).map(([h, l]) => (
            <Link key={h} href={h} className={muted}>{l}</Link>
          ))}
          <Link href="/free-tools" className={muted}>Free tools</Link>
          <Link href="/pricing" className={`${session ? "hidden sm:inline" : ""} ${muted}`}>Pricing</Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {me && (
            <span className={`hidden rounded-full px-3 py-1 text-xs sm:inline border border-white/10 bg-white/[0.03] text-zinc-700`}>
              {me.search_credits} searches · {me.teardown_credits} teardowns
            </span>
          )}
          {me?.admin && <Link href="/admin" className={muted}>Admin</Link>}
          {session ? (
            <button className={muted} onClick={() => supabase.auth.signOut().then(() => (location.href = "/"))}>Sign out</button>
          ) : (
            <Link href="/login" className="btn-grad rounded-full px-4 py-1.5 font-medium">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
