import Link from "next/link";
import Header from "@/components/Header";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ogImage } from "@/lib/seo";

export const revalidate = 60;

const title = "ViralOwl Status";
const description = "Live health of the ViralOwl website, database, search and weekly trend scans.";
export const metadata = { title, description, alternates: { canonical: "/status" }, openGraph: { title, description, url: "/status", images: [ogImage(title)] } };

type Check = { name: string; ok: boolean; detail: string };

const HOUR = 3600_000;
const TREND_MAX_AGE = 8 * 24 * HOUR;
const PROVIDER_WINDOW = 6 * HOUR;

const withTimeout = <T,>(p: PromiseLike<T>, ms = 5000) => Promise.race([Promise.resolve(p), new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

const ago = (iso: string, now: number) => {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
};

async function checks(now: number): Promise<{ checks: Check[]; latency: number | null }> {
  const t0 = Date.now();
  const [db, search, trend, errors] = await Promise.allSettled([
    withTimeout(supabaseAdmin.from("app_state").select("key").limit(1)),
    withTimeout(supabaseAdmin.from("searches").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle()),
    withTimeout(supabaseAdmin.from("trend_videos").select("scanned_at").order("scanned_at", { ascending: false }).limit(1).maybeSingle()),
    withTimeout(supabaseAdmin.from("app_state").select("value").eq("key", "provider_errors").maybeSingle()),
  ]);
  const dbOk = db.status === "fulfilled" && !db.value.error;
  const latency = dbOk ? Date.now() - t0 : null;
  const lastSearch = search.status === "fulfilled" ? (search.value.data?.created_at as string | undefined) : undefined;
  const lastScan = trend.status === "fulfilled" ? (trend.value.data?.scanned_at as string | undefined) : undefined;
  const recent = errors.status === "fulfilled" ? ((errors.value.data?.value as { at: string; platform: string }[] | null) ?? []).filter((e) => now - new Date(e.at).getTime() < PROVIDER_WINDOW) : null;
  const platforms = recent ? [...new Set(recent.map((e) => e.platform))] : [];
  return {
    latency,
    checks: [
      { name: "Website and API", ok: true, detail: "Serving requests" },
      { name: "Database and sign-in", ok: dbOk, detail: dbOk ? `Reachable (${latency} ms)` : "Not reachable right now" },
      { name: "Search", ok: dbOk && !!lastSearch, detail: lastSearch ? `Last search ${ago(lastSearch, now)}` : "No recent search data" },
      { name: "Data sources", ok: recent !== null && platforms.length === 0, detail: recent === null ? "Unknown" : platforms.length ? `Errors in the last 6 h from: ${platforms.join(", ")}. Some results may be partial.` : "No source errors in the last 6 h" },
      { name: "Weekly trend scan", ok: !!lastScan && now - new Date(lastScan).getTime() < TREND_MAX_AGE, detail: lastScan ? `Last scan ${ago(lastScan, now)}` : "No scan data" },
    ],
  };
}

const Badge = ({ ok }: { ok: boolean }) => (
  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${ok ? "bg-cyan/15 text-cyan" : "bg-magenta/15 text-magenta"}`}>
    <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-cyan" : "bg-magenta"}`} />
    {ok ? "Operational" : "Degraded"}
  </span>
);

export default async function Status() {
  const now = Date.now();
  const { checks: list } = await checks(now);
  const allOk = list.every((c) => c.ok);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-14">
        <p className="eyebrow text-cyan">Status</p>
        <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] text-ink">{allOk ? "All systems operational" : "Some systems are degraded"}</h1>
        <p className="mt-4 text-sm text-zinc-500">Checked <time dateTime={new Date(now).toISOString()}>{new Date(now).toUTCString()}</time>. Refreshes every minute.</p>
        <ul className="mt-10 divide-y divide-white/10 rounded-2xl border border-white/10">
          {list.map((c) => (
            <li key={c.name} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-medium text-ink">{c.name}</p>
                <p className="mt-0.5 text-sm text-zinc-600">{c.detail}</p>
              </div>
              <Badge ok={c.ok} />
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-zinc-600">Search results are cached for 20 to 48 hours, so cached searches keep working when a data source is temporarily unavailable. If something looks wrong, <Link href="/contact" className="text-cyan hover:underline">contact us</Link>.</p>
      </main>
    </>
  );
}
