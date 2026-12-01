"use client";

import Link from "next/link";
import { useState } from "react";
import WorkingNote from "@/components/WorkingNote";
import { authFetch } from "@/lib/hooks/useSession";
import { viewsPerDay } from "@/lib/scaling";
import type { Item, Platform, VideoData } from "@/lib/types";

const TOP = 5;
const OPTIONS: { p: Platform; label: string; free: boolean }[] = [
  { p: "youtube", label: "YouTube Shorts", free: true },
  { p: "tiktok", label: "TikTok", free: false },
  { p: "reels", label: "Instagram Reels", free: false },
];

/** Reads the comments on the top videos of one platform and opens the audience insight. */
export default function AudienceBar({ token, items, paid, searchId, query }: { token: string; items: Partial<Record<Platform, Item[]>>; paid: boolean; searchId?: string | null; query?: string }) {
  const [busy, setBusy] = useState<Platform | null>(null);
  const [err, setErr] = useState<{ text: string; upgrade?: boolean } | null>(null);
  const pick = (p: Platform) =>
    (items[p] ?? [])
      .filter((i) => i.kind === "video" && (i.data as VideoData).comments > 0 && (i.relevance == null || i.relevance >= 40))
      .sort((a, b) => viewsPerDay(b.data as VideoData) - viewsPerDay(a.data as VideoData))
      .slice(0, TOP);
  const options = OPTIONS.filter((o) => pick(o.p).length);
  if (!options.length) return null;

  async function run(p: Platform) {
    setBusy(p); setErr(null);
    const r = await authFetch(token, "/api/insights", { method: "POST", body: JSON.stringify({ itemIds: pick(p).map((i) => i.id), searchId, query }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (r.ok) location.href = `/app/insights/${j.id}`;
    else setErr({ text: j.error ?? "Could not read comments", upgrade: j.code === "PAID_ONLY" });
  }

  return (
    <section aria-label="Audience insights" className="mt-4 rounded-2xl border border-violet/30 bg-violet/[0.06] p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-2">
          <b className="text-ink">Audience insights</b>
          <span className="ml-2 text-zinc-500">What viewers ask, doubt and want, from comments on the top {TOP} videos.</span>
        </div>
        {options.map((o) => (
          <button key={o.p} type="button" disabled={!!busy} onClick={() => run(o.p)} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 transition-colors hover:border-cyan/60 disabled:opacity-50">
            {busy === o.p ? "Reading comments…" : o.label}
            <span className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${o.free ? "bg-cyan/15 text-cyan" : "bg-amber-400/15 text-amber-300"}`}>{o.free ? "Free" : paid ? "Paid" : "Paid plan"}</span>
          </button>
        ))}
      </div>
      {err && <p className="mt-2 text-xs text-amber-300">{err.text}{err.upgrade && <> · <Link href="/pricing" className="underline">See plans</Link></>}</p>}
      {busy && <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md shadow-2xl"><WorkingNote stages={["Reading public comments", "Filtering spam and tags", "Grouping what the audience talks about", "Writing hooks from their words"]} typical={20} /></div>}
    </section>
  );
}
