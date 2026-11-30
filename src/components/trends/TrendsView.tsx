"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { fmt, ago } from "@/components/format";
import { TREND_CATEGORIES, TREND_PLATFORMS, type TrendVideo } from "@/lib/trendCategories";

type Data = { videos: TrendVideo[]; totals: Record<string, number>; scannedAt: string; full: boolean };
const KINDS = [
  { id: "all", label: "All videos" },
  { id: "selling", label: "Selling videos" },
  { id: "channel", label: "Channel-building" },
] as const;
const PLATFORM_LABEL: Record<string, string> = Object.fromEntries(TREND_PLATFORMS.map((p) => [p.id, p.label]));

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors ${on ? "border-cyan bg-cyan/15 text-ink" : "border-white/10 text-zinc-600 hover:border-white/30"}`}>
      {children}
    </button>
  );
}

function Thumb({ src, title }: { src?: string; title: string }) {
  const [broken, setBroken] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  if (src && !broken) return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-cover" />;
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan/15 via-white/[0.03] to-violet-500/15 p-6 text-center">
      <p className="line-clamp-4 text-sm text-zinc-600 [overflow-wrap:anywhere]">{title || "Preview unavailable"}</p>
    </div>
  );
}

function Card({ v }: { v: TrendVideo }) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
      <a href={v.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-[9/12] bg-white/5">
        <Thumb src={v.thumbnail} title={v.title} />
        <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs">{PLATFORM_LABEL[v.platform] ?? v.platform}</span>
        <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs font-medium ${v.kind === "selling" ? "bg-lime-400/90 text-black" : "bg-violet-500/90 text-white"}`}>
          {v.kind === "selling" ? "Selling" : "Channel"}
        </span>
        <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-sm font-semibold">{fmt(v.views)} views</span>
      </a>
      <div className="flex flex-1 flex-col gap-2 p-3 text-sm">
        <p className="line-clamp-2 break-words text-ink [overflow-wrap:anywhere]">{v.title || "(no caption)"}</p>
        <p className="text-xs text-zinc-600 [overflow-wrap:anywhere]">@{v.creator} · {ago(v.publishedAt)} · {fmt(v.likes)} likes</p>
        {v.product && <p className="text-xs text-zinc-600">Product: <span className="text-ink">{v.product}</span></p>}
        {v.ads && (
          <div className="mt-auto rounded-lg border border-cyan/30 bg-cyan/5 p-2 text-xs">
            <p className="font-medium text-ink">Facebook ads for “{v.ads.query}”</p>
            <p className="mt-0.5 text-zinc-600">{v.ads.active}{v.ads.capped ? "+" : ""} active ads · {v.ads.stores}{v.ads.capped ? "+" : ""} stores · longest {v.ads.longestDays}d</p>
            {v.ads.top[0] && (
              <a href={v.ads.top[0].libraryUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-cyan hover:underline">
                {v.ads.top[0].pageName} ({v.ads.top[0].daysRunning}d) ↗
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function TrendsView({ initial }: { initial: Data }) {
  const { session, ready } = useSession();
  const [data, setData] = useState(initial);
  const [cat, setCat] = useState<string>("all");
  const [platform, setPlatform] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");

  useEffect(() => {
    if (!session) return;
    authFetch(session.access_token, "/api/trends").then(async (r) => r.ok && setData(await r.json()));
  }, [session]);

  const cats = TREND_CATEGORIES.filter((c) => data.totals[c.slug]);
  const shown = useMemo(
    () => data.videos.filter((v) => (cat === "all" || v.category === cat) && (platform === "all" || v.platform === platform) && (kind === "all" || v.kind === kind)),
    [data, cat, platform, kind],
  );
  const groups = (cat === "all" ? cats : cats.filter((c) => c.slug === cat)).map((c) => ({ c, items: shown.filter((v) => v.category === c.slug) }));

  if (!cats.length) return <p className="mt-10 text-zinc-600">Trends are being collected. Check back soon.</p>;

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Category">
          <Chip on={cat === "all"} onClick={() => setCat("all")}>All categories</Chip>
          {cats.map((c) => <Chip key={c.slug} on={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</Chip>)}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Platform">
          <Chip on={platform === "all"} onClick={() => setPlatform("all")}>All platforms</Chip>
          {TREND_PLATFORMS.map((p) => <Chip key={p.id} on={platform === p.id} onClick={() => setPlatform(p.id)}>{p.label}</Chip>)}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Video type">
          {KINDS.map((k) => <Chip key={k.id} on={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</Chip>)}
        </div>
        {data.scannedAt && <p className="text-xs text-zinc-600">Updated {new Date(data.scannedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · refreshed weekly</p>}
      </div>

      {groups.map(({ c, items }) => {
        const hidden = data.full ? 0 : (data.totals[c.slug] ?? 0) - data.videos.filter((v) => v.category === c.slug).length;
        return (
          <section key={c.slug} className="mt-10" aria-labelledby={`t-${c.slug}`}>
            <h2 id={`t-${c.slug}`} className="text-2xl font-semibold text-ink">{c.name} <span className="text-base font-normal text-zinc-600">· {data.totals[c.slug]} videos</span></h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((v) => <Card key={v.id} v={v} />)}
              {hidden > 0 && ready && !session && (
                <Link href="/login?mode=signup&next=/trends" className="flex aspect-[9/12] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-cyan/40 bg-gradient-to-b from-cyan/10 to-transparent p-4 text-center">
                  <span className="text-3xl font-bold text-ink">+{hidden}</span>
                  <span className="text-sm text-zinc-600">more {c.name.toLowerCase()} videos</span>
                  <span className="btn-grad mt-2 rounded-full px-4 py-2 text-sm font-semibold">Sign up free</span>
                </Link>
              )}
              {!items.length && <p className="col-span-full text-sm text-zinc-600">No videos match these filters.</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
