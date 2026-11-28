import Link from "next/link";
import Header from "@/components/Header";
import { FREE_TOOLS } from "@/lib/freeTools";

const title = "Free Ad Research Tools: Hook Generator, Hook Analyzer, Ads Lookup";
const description = "Free tools for media buyers and creative teams: generate video ad hooks, analyze TikTok and Shorts hooks, and look up any brand's running Facebook ads. No signup needed.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/free-tools" },
  openGraph: { title, description, url: "/free-tools" },
  twitter: { card: "summary", title, description },
};

export default function FreeTools() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] font-bold leading-none text-ink">Free ad research tools</h1>
        <p className="mt-3 max-w-2xl text-lg text-zinc-600">No signup, no card. Find hooks that stop the scroll and see what brands are running right now.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {FREE_TOOLS.map((t) => (
            <Link key={t.slug} href={`/free-tools/${t.slug}`} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 transition-colors duration-150 hover:border-ink/40">
              <div className="text-3xl">{t.emoji}</div>
              <h2 className="mt-3 text-lg font-semibold">{t.name}</h2>
              <p className="mt-1 flex-1 text-sm text-zinc-600">{t.short}</p>
              <span className="mt-4 text-xs font-medium text-ink">{t.limit} →</span>
            </Link>
          ))}
        </div>
        <section className="mt-14 rounded-2xl bg-ink p-8 text-white">
          <h2 className="text-2xl font-semibold">Need the full picture?</h2>
          <p className="mt-2 max-w-2xl text-zinc-300">AdRadar finds running Meta ads and 14-day viral TikTok & Shorts videos for any product, tears them down with AI and turns them into ready-to-shoot creative briefs.</p>
          <Link href="/login?mode=signup&next=/app" className="mt-5 inline-block rounded-lg bg-signal px-5 py-2.5 font-medium text-ink transition-colors duration-150 hover:bg-white">Start free – 3 searches</Link>
        </section>
      </main>
    </>
  );
}
