import Header from "@/components/Header";
import TrendsView from "@/components/trends/TrendsView";
import Link from "next/link";
import { loadTrends } from "@/lib/trends";
import { TREND_CATEGORIES } from "@/lib/trendCategories";
import { ogImage } from "@/lib/seo";

export const revalidate = 3600;

const title = "Trending Product Videos on TikTok, Reels, Facebook and Shorts";
const description = "The most-viewed short videos of the last 7 days by category, split into selling videos and channel-building videos, with the Facebook ads running for each product.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/trends" },
  openGraph: { title, description, url: "/trends", images: [ogImage(title)] },
  twitter: { card: "summary_large_image", title, description, images: [ogImage(title)] },
};

export default async function Trends() {
  const initial = await loadTrends(false);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm font-medium uppercase tracking-widest text-cyan">Video trends · last 7 days</p>
        <h1 className="mt-2 text-[clamp(2.25rem,5vw,4rem)] font-bold leading-none text-ink">What is going viral right now</h1>
        <p className="mt-3 max-w-2xl text-lg text-zinc-600">
          Top short videos by category across TikTok, Instagram, Facebook and YouTube Shorts. Selling videos show how many stores run Facebook ads for the same product.
        </p>
        <TrendsView initial={initial} />
        <nav aria-label="Trends by category" className="mt-12 flex flex-wrap gap-2 border-t border-white/10 pt-8">
          {TREND_CATEGORIES.map((c) => <Link key={c.slug} href={`/trends/${c.slug}`} className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-600 hover:border-cyan/50 hover:text-ink">Viral {c.name} videos this week</Link>)}
        </nav>
      </main>
    </>
  );
}
