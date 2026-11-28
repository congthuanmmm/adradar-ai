import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Crossfade from "@/components/landing/Crossfade";
import HeroSearch from "@/components/landing/HeroSearch";
import MagneticLink from "@/components/landing/Magnetic";
import Marquee from "@/components/landing/Marquee";
import RevealObserver from "@/components/landing/Reveal";
import Steps from "@/components/landing/Steps";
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

const feedImages = [
  { src: "/images/feed-1.webp", alt: "Hand scrolling a short-form video ad on a phone" },
  { src: "/images/feed-2.webp", alt: "Laptop showing a grid of running video ads and charts" },
  { src: "/images/feed-3.webp", alt: "Phone on a stand playing a viral creator video" },
];

const toolImages = [
  { src: "/images/tool-1.webp", alt: "Creator filming a product hook with a ring light" },
  { src: "/images/tool-2.webp", alt: "Editor reviewing the first seconds of a video on a tablet" },
  { src: "/images/tool-3.webp", alt: "Marketer browsing running ad creatives on two monitors" },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <RevealObserver />
      <Header />
      <main>
        <section className="relative isolate -mt-[72px] flex min-h-[100dvh] flex-col overflow-hidden">
          <Image src="/images/hero-grid.webp" alt="" fill priority sizes="100vw" className="-z-10 scale-105 object-cover opacity-55 blur-[3px]" />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(7,7,12,0.92)_0%,rgba(7,7,12,0.7)_45%,rgba(7,7,12,0.45)_70%,rgba(7,7,12,0.9)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-paper" />
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-32 text-center">
            <h1 className="max-w-5xl text-balance text-[clamp(2.5rem,6.5vw,6rem)] font-bold leading-[0.98]">
              Find the ads that win. Know <span className="text-grad">why</span> they work.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-zinc-700">Running Meta ads and 14-day viral TikTok and Shorts for any product, torn down by AI into briefs you can shoot.</p>
            <div className="mt-10 w-full">
              <HeroSearch />
              <p className="mt-3 text-sm text-zinc-600">Free, no signup needed.</p>
            </div>
          </div>
        </section>

        <Marquee />

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-28 md:grid-cols-[5fr_6fr]">
          <div className="reveal">
            <Crossfade images={feedImages} />
          </div>
          <div className="reveal">
            <h2 className="text-4xl font-bold md:text-5xl">Three platforms, one search</h2>
            <p className="mt-4 max-w-prose text-lg text-zinc-600">Type a product once. AdRadar pulls what brands are paying to run and what creators are breaking out with, ranked and filtered for relevance.</p>
            <dl className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {[
                ["Meta Ad Library", "Active Facebook and Instagram ads with days running, variants and a Scaling, Testing or Evergreen signal."],
                ["TikTok", "Videos posted in the last 14 days, sorted by views, with sponsored posts flagged."],
                ["YouTube Shorts", "Breakout Shorts from the last 14 days for the same keywords."],
              ].map(([k, v]) => (
                <div key={k} className="py-4">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="mt-1 text-zinc-600">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="reveal max-w-3xl text-4xl font-bold md:text-5xl">From viral video to a brief your creator can shoot</h2>
          <div className="mt-12">
            <Steps />
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-28">
          <div className="reveal">
            <h2 className="text-4xl font-bold md:text-5xl">Built for creative teams, not just ad counters</h2>
            <p className="mt-4 max-w-prose text-lg text-zinc-600">Meta-only spy tools tell you an ad exists. AdRadar tells you why it works and what to shoot next.</p>
          </div>
          <div className="reveal mt-10 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] px-6 backdrop-blur">
            <table className="w-full min-w-[520px] text-left">
              <thead className="text-sm text-zinc-500">
                <tr className="border-b border-white/10">
                  <th className="py-4 font-medium">Capability</th>
                  <th className="py-4 font-medium text-cyan">{APP_NAME}</th>
                  <th className="py-4 font-medium">Meta-only spy tools</th>
                </tr>
              </thead>
              <tbody>
                {compare.map(([k, , other]) => (
                  <tr key={k} className="border-b border-white/10 last:border-0">
                    <td className="py-4 pr-4">{k}</td>
                    <td className="py-4 pr-4 font-semibold text-cyan">Yes</td>
                    <td className="py-4 text-zinc-500">{other}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-[6fr_5fr]">
          <div className="reveal">
            <h2 className="text-4xl font-bold md:text-5xl">Try it free, right now</h2>
            <p className="mt-4 max-w-prose text-lg text-zinc-600">Three tools that work without an account.</p>
            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {FREE_TOOLS.map((t) => (
                <li key={t.slug}>
                  <Link href={`/free-tools/${t.slug}`} className="group flex items-start gap-4 py-5">
                    <span className="text-2xl" aria-hidden>{t.emoji}</span>
                    <span className="flex-1">
                      <span className="font-semibold transition-colors duration-150 group-hover:text-cyan">{t.name}</span>
                      <span className="mt-1 block text-zinc-600">{t.short}</span>
                    </span>
                    <span className="text-sm text-zinc-500">{t.limit}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal">
            <Crossfade images={toolImages} />
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-28">
          <h2 className="reveal text-4xl font-bold md:text-5xl">Questions</h2>
          <dl className="reveal mt-8 divide-y divide-white/10 border-y border-white/10">
            {faq.map(([q, a]) => (
              <div key={q} className="py-5">
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-2 text-zinc-600">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="relative isolate overflow-hidden border-t border-white/10 py-28">
          <div className="absolute left-1/2 top-1/2 -z-10 h-[420px] w-[720px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan/25 via-violet/30 to-magenta/25 blur-[100px]" />
          <div className="reveal mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 text-center">
            <h2 className="max-w-3xl text-balance text-[clamp(2.25rem,5vw,4.5rem)] font-bold leading-none">
              Your next winning creative is <span className="text-grad">already running</span>
            </h2>
            <MagneticLink href="/login?mode=signup&next=/app" className="btn-grad rounded-full px-8 py-4 text-lg font-semibold">
              Start free with 3 searches
            </MagneticLink>
          </div>
        </section>
      </main>
    </>
  );
}
