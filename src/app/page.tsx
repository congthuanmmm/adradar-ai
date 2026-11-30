import Link from "next/link";
import Header from "@/components/Header";
import HeroSearch from "@/components/landing/HeroSearch";
import MagneticLink from "@/components/landing/Magnetic";
import Marquee from "@/components/landing/Marquee";
import AgentDemo from "@/components/landing/AgentDemo";
import RevealObserver from "@/components/landing/Reveal";
import Steps from "@/components/landing/Steps";
import MergeHeadline from "@/components/landing/MergeHeadline";
import { FAQ as faq } from "@/lib/faq";
import { FREE_TOOLS } from "@/lib/freeTools";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

const compare: [string, boolean, string][] = [
  ["Running Meta ads with days running and variants", true, "Yes"],
  ["Breakout TikTok and YouTube Shorts from the last 7 days", true, "No"],
  ["AI teardown of hook, script and storyboard", true, "No"],
  ["Ready-to-shoot creative briefs", true, "No"],
  ["Swipe boards with public share links", true, "Sometimes"],
  ["Works in the browser, nothing to install", true, "Often a desktop app"],
];

const jsonLd = [
  { "@context": "https://schema.org", "@type": "WebApplication", name: APP_NAME, url: SITE_URL, applicationCategory: "BusinessApplication", operatingSystem: "Web", description: TAGLINE, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
];

export const revalidate = 3600;

const words = (text: string, start: number) =>
  text.split(" ").map((w, i) => (
    <span key={i} className="word-in" style={{ "--d": `${start + i * 0.08}s` } as React.CSSProperties}>
      {w}&nbsp;
    </span>
  ));

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <RevealObserver />
      <Header />
      <main className="overflow-x-clip">
        <section className="relative isolate -mt-[72px] flex min-h-[100dvh] flex-col">
          <div aria-hidden className="scan-beams">
            <span style={{ top: "34%", "--t": "7s", "--d": "0.6s" } as React.CSSProperties} />
            <span style={{ top: "58%", "--t": "9s", "--d": "3.4s" } as React.CSSProperties} />
            <span style={{ top: "79%", "--t": "11s", "--d": "6s" } as React.CSSProperties} />
          </div>
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-10 pt-32 text-center">
            <h1 className="max-w-5xl text-[clamp(1.9rem,4.5vw,4.1rem)] leading-[1.05] tracking-tight">
              <span className="block font-semibold text-zinc-500">
                {words("Find the ads that win.", 0)}
              </span>
              <span className="block font-serif text-ink">
                {words("Know why they work.", 0.45)}
              </span>
            </h1>
            <p className="word-in mt-7 max-w-2xl text-lg text-zinc-500" style={{ "--d": "1.1s" } as React.CSSProperties}>
              ViralOwl finds <span className="text-ink">running Meta ads</span> and <span className="text-ink">7-day viral TikTok, Shorts and Reels</span> for any product, then turns them into <span className="text-ink">briefs you can shoot</span>.
            </p>
            <div className="word-in mt-10 w-full" style={{ "--d": "1.3s" } as React.CSSProperties}>
              <HeroSearch />
              <p className="mt-3 text-sm text-zinc-600">Try demo results with no signup. Live search: free account, 3 searches included.</p>
            </div>
          </div>
          <div className="word-in" style={{ "--d": "1.5s" } as React.CSSProperties}>
            <Marquee />
          </div>
        </section>

        <AgentDemo />

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="reveal max-w-3xl text-4xl font-semibold md:text-5xl">From viral video to <span className="text-grad">a brief your creator can shoot</span></h2>
          <div className="mt-12">
            <Steps />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-2">
          <div className="reveal">
            <h2 className="text-3xl font-semibold md:text-4xl">Built for creative teams, <span className="text-grad">not just ad counters</span></h2>
            <p className="mt-3 text-zinc-600">Meta-only spy tools tell you an ad exists. ViralOwl tells you why it works and what to shoot next.</p>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] px-5 backdrop-blur">
              <table className="w-full text-left text-sm">
                <thead className="text-zinc-500">
                  <tr className="border-b border-white/10">
                    <th className="py-3 pr-3 font-medium">Capability</th>
                    <th className="py-3 pr-3 font-medium text-cyan">{APP_NAME}</th>
                    <th className="py-3 font-medium">Meta-only tools</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map(([k, , other]) => (
                    <tr key={k} className="border-b border-white/10 last:border-0">
                      <td className="py-3 pr-3">{k}</td>
                      <td className="py-3 pr-3 font-semibold text-cyan">Yes</td>
                      <td className="py-3 text-zinc-500">{other}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="reveal">
            <h2 className="text-3xl font-semibold md:text-4xl">Try it free, <span className="text-grad">right now</span></h2>
            <p className="mt-3 text-zinc-600">Three tools that work without an account.</p>
            <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
              {FREE_TOOLS.map((t) => (
                <li key={t.slug}>
                  <Link href={`/free-tools/${t.slug}`} className="group flex items-start gap-4 py-5">
                    <span className="text-2xl" aria-hidden>{t.emoji}</span>
                    <span className="flex-1">
                      <span className="font-semibold transition-colors duration-150 group-hover:text-cyan">{t.name}</span>
                      <span className="mt-1 block text-zinc-600">{t.short}</span>
                    </span>
                    <span className="whitespace-nowrap text-sm text-zinc-500">{t.limit}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-16">
          <h2 className="reveal text-4xl font-semibold md:text-5xl">Questions</h2>
          <div className="reveal mt-8 divide-y divide-white/10 border-y border-white/10">
            {faq.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-xl text-zinc-500 transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-zinc-600">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative isolate overflow-hidden border-t border-white/10 py-28">
          <div className="absolute left-1/2 top-1/2 -z-10 h-[420px] w-[720px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan/25 via-violet/30 to-magenta/25 blur-[100px]" />
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 text-center">
            <MergeHeadline white="Your next winning creative is" color="already running" />
            <MagneticLink href="/login?mode=signup&next=/app" className="btn-grad rounded-full px-8 py-4 text-lg font-semibold">
              Start free with 3 searches
            </MagneticLink>
          </div>
        </section>
      </main>
    </>
  );
}
