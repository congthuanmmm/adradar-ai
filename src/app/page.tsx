import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import HeroSearch from "@/components/landing/HeroSearch";
import { FREE_TOOLS } from "@/lib/freeTools";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

const faq: [string, string][] = [
  ["Where does the ad data come from?", "Running Facebook and Instagram ads come from the public Meta Ad Library. Viral videos come from TikTok and YouTube Shorts posted in the last 14 days."],
  ["Do you show ad spend or ROAS?", "No. Meta does not publish spend for commercial ads, so we show the signals that are public: days running, variant count and how many Pages use the same creative."],
  ["What does the AI teardown include?", "The hook in the first 3 seconds, full transcript, scene-by-scene storyboard, pain points, objections, offer, angle, pacing and a formula you can reuse."],
  ["Is there a free plan?", "Every new account gets 3 searches and 2 AI teardowns with no card. The free tools work without an account."],
  ["Do I need to install anything?", "No. Everything runs in the browser, so your team and creators can open shared boards from any device."],
];

const compare: [string, boolean, string][] = [
  ["Running Meta ads with days running and variants", true, "Yes"],
  ["Breakout TikTok and YouTube Shorts from the last 14 days", true, "No"],
  ["AI teardown of hook, script and storyboard", true, "No"],
  ["Ready-to-shoot creative briefs", true, "No"],
  ["Swipe boards with public share links", true, "Sometimes"],
  ["Works in the browser, nothing to install", true, "Often a desktop app"],
];

const jsonLd = [
  { "@context": "https://schema.org", "@type": "WebApplication", name: APP_NAME, url: SITE_URL, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: TAGLINE, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <main>
      <section className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-ink text-white">
        <Header tone="dark" />
        <Image src="/images/hero.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/60 via-ink/30 to-ink" />
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-28 text-center">
          <h1 className="max-w-5xl text-[clamp(3rem,7vw,6.5rem)] font-bold leading-[0.95]">
            Find the ads that win. Know <span className="text-signal">why</span> they work.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-zinc-200">Running Meta ads and 14-day viral TikTok and Shorts for any product, torn down by AI into briefs you can shoot.</p>
          <div className="mt-10 w-full">
            <HeroSearch />
            <p className="mt-3 text-sm text-zinc-300">Free, no signup needed.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 md:grid-cols-[5fr_6fr]">
        <Image src="/images/feed.webp" alt="Phone showing a short-form video ad feed" width={800} height={1000} className="w-full rounded-2xl object-cover" />
        <div>
          <h2 className="text-4xl font-bold text-ink">Three platforms, one search</h2>
          <p className="mt-4 max-w-prose text-zinc-600">Type a product once. AdRadar pulls what brands are paying to run and what creators are breaking out with, ranked and filtered for relevance.</p>
          <dl className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200">
            {[
              ["Meta Ad Library", "Active Facebook and Instagram ads with days running, variants and a Scaling, Testing or Evergreen signal."],
              ["TikTok", "Videos posted in the last 14 days, sorted by views, with sponsored posts flagged."],
              ["YouTube Shorts", "Breakout Shorts from the last 14 days for the same keywords."],
            ].map(([k, v]) => (
              <div key={k} className="py-4">
                <dt className="font-semibold text-ink">{k}</dt>
                <dd className="mt-1 text-zinc-600">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="max-w-3xl text-4xl font-bold text-ink">From viral video to a brief your creator can shoot</h2>
          <Image src="/images/storyboard.webp" alt="Storyboard frames laid out on a desk" width={1600} height={900} className="mt-10 w-full rounded-2xl object-cover" />
          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:divide-x md:divide-zinc-200">
            {[
              ["1. Find", "Spot ads that keep running and videos that broke out this week for your product."],
              ["2. Tear down", "AI watches the video and maps the hook, script, storyboard, pain points and offer."],
              ["3. Brief", "Get hook variations, a shot-by-shot script, CTA and ad copy for your own product."],
            ].map(([t, d]) => (
              <li key={t} className="md:px-8 md:first:pl-0">
                <h3 className="font-semibold text-ink">{t}</h3>
                <p className="mt-2 text-zinc-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-ink py-24 text-white">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-4xl font-bold">Built for creative teams, not just ad counters</h2>
          <p className="mt-4 max-w-prose text-zinc-300">Meta-only spy tools tell you an ad exists. AdRadar tells you why it works and what to shoot next.</p>
          <table className="mt-10 w-full text-left">
            <thead className="text-sm text-zinc-400">
              <tr className="border-b border-white/15">
                <th className="py-3 font-medium">Capability</th>
                <th className="py-3 font-medium text-signal">{APP_NAME}</th>
                <th className="py-3 font-medium">Meta-only spy tools</th>
              </tr>
            </thead>
            <tbody>
              {compare.map(([k, , other]) => (
                <tr key={k} className="border-b border-white/10">
                  <td className="py-4 pr-4">{k}</td>
                  <td className="py-4 pr-4 font-semibold text-signal">Yes</td>
                  <td className="py-4 text-zinc-400">{other}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 md:grid-cols-[6fr_5fr]">
        <div>
          <h2 className="text-4xl font-bold text-ink">Try it free, right now</h2>
          <p className="mt-4 max-w-prose text-zinc-600">Three tools that work without an account.</p>
          <ul className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200">
            {FREE_TOOLS.map((t) => (
              <li key={t.slug}>
                <Link href={`/free-tools/${t.slug}`} className="group flex items-start gap-4 py-5">
                  <span className="text-2xl" aria-hidden>{t.emoji}</span>
                  <span className="flex-1">
                    <span className="font-semibold text-ink group-hover:underline">{t.name}</span>
                    <span className="mt-1 block text-zinc-600">{t.short}</span>
                  </span>
                  <span className="text-sm text-zinc-500">{t.limit}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Image src="/images/creator.webp" alt="Creator filming a product video on a phone" width={800} height={1000} className="w-full rounded-2xl object-cover" />
      </section>

      <section className="bg-white py-24">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-4xl font-bold text-ink">Questions</h2>
          <dl className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200">
            {faq.map(([q, a]) => (
              <div key={q} className="py-5">
                <dt className="font-semibold text-ink">{q}</dt>
                <dd className="mt-2 text-zinc-600">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-signal py-20 text-ink">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 text-center">
          <h2 className="max-w-3xl text-[clamp(2.25rem,5vw,4rem)] font-bold leading-none">Your next winning creative is already running</h2>
          <Link href="/login?mode=signup&next=/app" className="rounded-lg bg-ink px-6 py-3 font-medium text-white transition-colors duration-150 hover:bg-ink-soft">Start free with 3 searches</Link>
        </div>
      </section>
      </main>
    </>
  );
}
