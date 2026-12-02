import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BeautyTrendsCta from "@/components/trends/BeautyTrendsCta";
import { loadTrends, TREND_SAMPLE_PER_PLATFORM } from "@/lib/trends";
import { FREE_TREND_PREVIEW, TREND_CATEGORIES, TREND_PLATFORMS } from "@/lib/trendCategories";
import { abs, breadcrumbLd, ldJson, ogImage } from "@/lib/seo";
import { VIRAL_WINDOW_DAYS } from "@/lib/site";

export const revalidate = 3600;
export const generateStaticParams = () => TREND_CATEGORIES.map((c) => ({ category: c.slug }));
export const dynamicParams = false;

const find = (slug: string) => TREND_CATEGORIES.find((c) => c.slug === slug);
const fmt = (n: number) => Intl.NumberFormat("en", { notation: "compact" }).format(n);
const dateFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const windowMs = VIRAL_WINDOW_DAYS * 86_400_000;

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const c = find((await params).category);
  if (!c) return {};
  const beauty = c.slug === "beauty";
  const title = `Viral ${c.name} videos this week`;
  const description = beauty
    ? "Explore a weekly sample of trending skincare videos from TikTok, Reels and YouTube Shorts, with original links, post dates and view counts."
    : `The most-viewed ${c.name.toLowerCase()} short videos posted in the last 7 days on TikTok, Instagram Reels, Facebook Reels and YouTube Shorts, refreshed every Sunday.`;
  const img = ogImage(title, "Trends");
  return { title, description, alternates: { canonical: `/trends/${c.slug}` }, openGraph: { title, description, url: `/trends/${c.slug}`, images: [img] }, twitter: { card: "summary_large_image", images: [img] } };
}

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const c = find((await params).category);
  if (!c) notFound();
  const beauty = c.slug === "beauty";
  const { videos, scannedAt } = await loadTrends(true, beauty ? c.slug : undefined);
  const scanTime = Date.parse(scannedAt);
  const stale = beauty && Number.isFinite(scanTime) && Date.now() - scanTime >= windowMs;
  const list = videos.filter((v) => {
    if (v.category !== c.slug) return false;
    if (!beauty) return true;
    const published = Date.parse(v.publishedAt);
    return published >= scanTime - windowMs && published <= scanTime;
  }).slice(0, 10);
  const byPlatform = TREND_PLATFORMS.map((p) => [p.label, list.filter((v) => v.platform === p.id).length] as const).filter(([, n]) => n);
  const selling = list.filter((v) => v.kind === "selling");
  const withAds = list.slice(0, FREE_TREND_PREVIEW).filter((v) => v.kind === "selling" && v.ads && v.ads.active > 0);
  const date = Number.isFinite(scanTime) ? dateFormat.format(scanTime) : null;
  const answer = list.length
    ? `The top ${c.name.toLowerCase()} video ${beauty ? "in this sample had" : "this week has"} ${fmt(list[0].views)} views on ${TREND_PLATFORMS.find((p) => p.id === list[0].platform)?.label ?? list[0].platform}. Of the top ${list.length}, ${selling.length} sell a product. ${withAds.length} of the top ${Math.min(FREE_TREND_PREVIEW, list.length)} also have running Facebook ads.`
    : beauty
      ? "No skincare video sample is available for the latest scan. You can search for skincare videos in the app."
      : `No ${c.name.toLowerCase()} videos from the last 7 days are stored yet. The scan runs every Sunday.`;
  const ld = [
    ...(!beauty || list.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: `Viral ${c.name} videos this week`, url: abs(`/trends/${c.slug}`), itemListElement: list.map((v, i) => ({ "@type": "ListItem", position: i + 1, url: v.url, name: v.title.slice(0, 110) })) }] : []),
    breadcrumbLd([["Home", "/"], ["Trends", "/trends"], [c.name, `/trends/${c.slug}`]]),
  ];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <nav aria-label="Breadcrumb" className="text-sm text-zinc-500"><Link href="/" className="hover:text-cyan">Home</Link> / <Link href="/trends" className="hover:text-cyan">Trends</Link></nav>
        <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.2rem)] font-semibold leading-[1.08] text-ink">Viral {c.name} videos this week</h1>
        {date ? <p className="mt-3 text-sm text-zinc-500">Scanned <time dateTime={scannedAt}>{date}</time> · videos posted in the {beauty ? "7 days before the scan" : "previous 7 days"}</p> : null}
        {stale ? <p className="mt-2 text-sm text-zinc-600">This sample is from an older scan. Search in the app for more recent videos.</p> : null}
        <div className="mt-8 rounded-2xl border border-cyan/30 bg-cyan/[0.06] p-6"><p className="text-lg leading-relaxed text-ink">{answer}</p>
          {byPlatform.length ? <p className="mt-2 text-sm text-zinc-600">By platform: {byPlatform.map(([l, n]) => `${l} ${n}`).join(" · ")}</p> : null}
        </div>
        {beauty && (
          <section className="mt-8">
            <h2 className="text-lg font-semibold text-ink">How we select videos</h2>
            <p className="mt-1 text-sm text-zinc-600">
              We search for skincare on TikTok, Instagram Reels, Facebook Reels and YouTube Shorts. From each source, we review up to {TREND_SAMPLE_PER_PLATFORM} candidates with the most views and use AI to filter for category relevance. This page ranks the eligible videos from the latest scan by view count and shows up to 10 videos posted in the {VIRAL_WINDOW_DAYS} days before that scan. View counts are public snapshots from the scan.
            </p>
          </section>
        )}
        <ol className="mt-10 space-y-3">
          {list.map((v, i) => (
            <li key={v.id} className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 text-sm text-zinc-500">
                <span className="font-display text-cyan">#{i + 1}</span>
                <span>{TREND_PLATFORMS.find((p) => p.id === v.platform)?.label}</span>
                <span>{fmt(v.views)} views</span>
                {beauty && <span>Posted <time dateTime={v.publishedAt}>{dateFormat.format(Date.parse(v.publishedAt))}</time></span>}
                <span>{v.kind === "selling" ? "Selling a product" : "Channel growth"}</span>
                {v.creator ? <span>@{v.creator}</span> : null}
              </div>
              <a href={v.url} target="_blank" rel="nofollow noopener" className="mt-2 block break-words font-medium text-ink [overflow-wrap:anywhere] hover:text-cyan">{v.title.slice(0, 160) || "Untitled video"}</a>
              {i < FREE_TREND_PREVIEW && v.product ? <p className="mt-1 text-sm text-zinc-600">Product: {v.product}{v.ads?.active ? ` · ${v.ads.active} running Facebook ads from ${v.ads.stores} stores` : ""}</p> : null}
            </li>
          ))}
        </ol>
        {list.length > FREE_TREND_PREVIEW ? <p className="mt-4 text-sm text-zinc-500"><Link href={`/login?mode=signup&next=/trends`} className="text-cyan hover:underline">Sign up free</Link> to see the product and running Facebook ads for every video.</p> : null}
        <div className="mt-10 flex flex-wrap gap-2">
          {TREND_CATEGORIES.filter((x) => x.slug !== c.slug).map((x) => <Link key={x.slug} href={`/trends/${x.slug}`} className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-600 hover:border-cyan/50 hover:text-ink">{x.name}</Link>)}
        </div>
        <div className="mt-10 rounded-2xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-magenta/10 p-7">
          <h2 className="text-xl font-semibold">Find videos for your own product</h2>
          <p className="mt-1 text-zinc-600">Search any product across TikTok, Reels and Shorts, then get an AI teardown. 3 free searches.</p>
          {beauty ? <BeautyTrendsCta query={c.query} hasResults={list.length > 0} /> : <Link href="/login?mode=signup&next=/app" className="btn-grad mt-4 inline-block rounded-full px-5 py-2.5 font-semibold">Start free →</Link>}
        </div>
      </main>
    </>
  );
}
