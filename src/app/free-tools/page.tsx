import Link from "next/link";
import Header from "@/components/Header";
import { FREE_TOOLS } from "@/lib/freeTools";
import { ogImage } from "@/lib/seo";

const title = "Free Ad Research Tools: Hook Generator, Hook Analyzer, Ads Lookup";
const description = "Free tools for media buyers and creative teams: generate video ad hooks, analyze TikTok and Shorts hooks, and look up any brand's running Facebook ads. No signup needed.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/free-tools" },
  openGraph: { title, description, url: "/free-tools", images: [ogImage(title)] },
  twitter: { card: "summary_large_image", title, description, images: [ogImage(title)] },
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
            <Link key={t.slug} href={`/free-tools/${t.slug}`} className="flex flex-col rounded-xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur transition-colors duration-150 hover:border-cyan/50">
              <div className="text-3xl">{t.emoji}</div>
              <h2 className="mt-3 text-lg font-semibold">{t.name}</h2>
              <p className="mt-1 flex-1 text-sm text-zinc-600">{t.short}</p>
              <span className="mt-4 text-xs font-medium text-cyan">{t.limit} →</span>
            </Link>
          ))}
        </div>
        <section className="mt-14 relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-magenta/10 p-8">
          <h2 className="text-2xl font-semibold">Need the full picture?</h2>
          <p className="mt-2 max-w-2xl text-zinc-600">ViralOwl finds running Meta ads and 7-day viral TikTok & Shorts videos for any product, tears them down with AI and turns them into ready-to-shoot creative briefs.</p>
          <Link href="/login?mode=signup&next=/app" className="mt-5 inline-block btn-grad rounded-full px-5 py-2.5 font-medium">Start free – 3 searches</Link>
        </section>
      </main>
    </>
  );
}
