import Link from "next/link";
import { DEMO_PRODUCT, getDemo, type DemoSnapshot } from "@/lib/demo";

const days = (iso: string | null) => (iso ? Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400_000)) : null);

function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold ${accent ? "text-cyan" : "text-ink"}`}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export default async function ProductDemo() {
  const s: DemoSnapshot | null = await getDemo().catch(() => null);
  const max = Math.max(1, ...(s?.daily ?? []).map((d) => d.n));
  const age = days(s?.publishedAt ?? null);
  const nicheAge = days(s?.firstSeen ?? null);
  return (
    <section aria-labelledby="demo-title" className="mx-auto max-w-6xl px-4 py-24" data-reveal>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Live product check</p>
      <h2 id="demo-title" className="mt-3 max-w-3xl text-[clamp(2rem,4.2vw,3.4rem)] font-bold leading-[1.05]">
        Is this product still early, or already saturated?
      </h2>
      <p className="mt-4 max-w-2xl text-zinc-600">
        One real product, checked with the same data AdRadar uses: the store page, the Meta Ad Library and an AI read of the free-traffic video.
      </p>

      <div className="mt-10 grid gap-6 rounded-[28px] border border-white/10 bg-[rgba(12,12,21,0.7)] p-4 backdrop-blur md:grid-cols-[minmax(0,300px)_1fr] md:p-6">
        <div className="relative mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl border border-white/10 bg-black">
          <video
            src="/demo/glow-pajama.mp4"
            poster="/demo/glow-pajama.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Organic short video promoting the light-up Christmas pajama set"
            className="aspect-[9/16] w-full object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur">Free-traffic Reel</span>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-semibold">{DEMO_PRODUCT.name}</h3>
              <p className="mt-0.5 text-sm text-zinc-500">{DEMO_PRODUCT.store} · niche: {DEMO_PRODUCT.niche}</p>
            </div>
            {s && <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-zinc-500">Updated {new Date(s.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Product page age" value={age === null ? "—" : `${age} days`} hint="Since the store published it" accent />
            <Stat label="Price" value={s?.price ? `$${s.price}` : "—"} hint={s?.sizes ? `${s.sizes} sizes` : undefined} />
            <Stat label="Hook score (AI)" value={s?.hook ? `${s.hook.score}/100` : "—"} hint={s?.hook?.type} />
            <Stat label="Active ads in niche" value={s ? String(s.activeAds) : "—"} hint="Meta Ad Library, all countries" />
            <Stat label="Stores advertising" value={s ? String(s.pages) : "—"} hint="Distinct Facebook Pages" />
            <Stat label="New ads, last 7 days" value={s ? String(s.new7d) : "—"} />
            <Stat label="Oldest ad still running" value={nicheAge === null ? "—" : `${nicheAge} days`} hint="A proven, scaling niche" />
            <Stat label="Niche Reels views, 14 days" value={s?.social ? compact(s.social.views) : "—"} hint={s?.social ? `${s.social.videos} public Reels · top ${compact(s.social.top)}` : undefined} />
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-xs text-zinc-500">New ads per day in this niche (14 days)</p>
            <div className="mt-3 flex h-24 items-end gap-1.5" role="img" aria-label={`New ads per day: ${(s?.daily ?? []).map((d) => d.n).join(", ")}`}>
              {(s?.daily ?? Array.from({ length: 14 }, () => ({ day: "", n: 0 }))).map((d, i) => (
                <div key={d.day || i} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <div className="w-full rounded-t bg-gradient-to-t from-violet to-cyan" style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, opacity: d.n ? 1 : 0.25 }} />
                </div>
              ))}
            </div>
          </div>

          {s?.hook?.why?.length ? (
            <ul className="mt-4 space-y-1 text-sm text-zinc-600">
              {s.hook.why.slice(0, 3).map((w) => <li key={w} className="flex gap-2"><span aria-hidden className="text-cyan">✓</span>{w}</li>)}
            </ul>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            <Link href={`/login?mode=signup&next=${encodeURIComponent("/app?q=glow pajama")}`} className="btn-grad rounded-full px-5 py-2.5 text-sm font-semibold">Check your product →</Link>
            <p className="text-[11px] leading-snug text-zinc-500">Example from public store and Meta Ad Library data, refreshed daily. Not affiliated with the store or any brand shown.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
