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
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 text-sm">
        <Link href="/" className="text-lg font-bold tracking-tight">
          <span className="text-indigo-600">●</span> {APP_NAME}
        </Link>
        <nav className="flex gap-4 text-zinc-600">
          <Link href="/app">Search</Link>
          <Link href="/app/boards">Swipe Boards</Link>
          <Link href="/app/teardowns">Teardowns</Link>
          <Link href="/free-tools">Free Tools</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {me && (
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700">
              {me.search_credits} searches · {me.teardown_credits} teardowns
            </span>
          )}
          {me?.admin && <Link href="/admin" className="text-zinc-500">Admin</Link>}
          {session ? (
            <button className="text-zinc-500" onClick={() => supabase.auth.signOut().then(() => (location.href = "/"))}>Sign out</button>
          ) : (
            <Link href="/login" className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
