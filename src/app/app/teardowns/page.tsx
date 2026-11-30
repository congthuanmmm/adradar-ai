"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import type { AdData, VideoData } from "@/lib/types";

type Row = { id: string; created_at: string; result: { summary: string; angle: string }; items: { platform: string; data: AdData | VideoData } };

export default function Teardowns() {
  const { session, ready } = useSession();
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/teardowns";
    if (session) authFetch(session.access_token, "/api/teardown").then(async (r) => setRows((await r.json()).teardowns ?? []));
  }, [session, ready]);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <h1 className="mb-4 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Your teardowns</h1>
        {rows.length === 0 && <p className="text-sm text-zinc-500">No teardowns yet. Run a search and click “AI Teardown”.</p>}
        <div className="space-y-2">
          {rows.map((r) => (
            <Link key={r.id} href={`/app/teardowns/${r.id}`} className="flex gap-3 rounded-lg border border-zinc-200 bg-surface p-3 transition-colors duration-150 hover:border-cyan/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.items?.data.thumbnail && <img src={r.items.data.thumbnail} alt="" className="h-20 w-14 rounded object-cover" referrerPolicy="no-referrer" />}
              <div className="text-sm">
                <div className="font-medium">{r.result.angle} · <span className="text-zinc-500">{r.items?.platform}</span></div>
                <p className="line-clamp-2 text-zinc-600">{r.result.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
