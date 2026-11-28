import Link from "next/link";
import Header from "@/components/Header";
import { TAGLINE } from "@/lib/site";

const features = [
  ["Running Ads Spy", "Search Meta (Facebook & Instagram) ads by product. See days running, variant count and funnel type at a glance."],
  ["14-day Viral Finder", "Top TikTok and YouTube Shorts videos posted in the last 14 days, ranked by views, with relevance and language filtering."],
  ["AI Teardown", "Hook in the first 3 seconds, full transcript, scene-by-scene storyboard, pain points, objections, offer and angle."],
  ["Creative Briefs", "Turn any winner into 8 hook variations, a shot-by-shot UGC script and ad copy for your own product."],
  ["Swipe Boards", "Save, tag and share collections with your team or creators. Media is backed up so expired ads stay viewable."],
  ["Fight creative fatigue", "Refill your testing pipeline with proven structures instead of guessing what to shoot next."],
];

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Find what&apos;s winning. Know why. Brief it in minutes.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-600">{TAGLINE}</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/app" className="rounded-md bg-indigo-600 px-6 py-3 font-medium text-white">Start free – 3 searches</Link>
            <Link href="/free-tools" className="rounded-md border border-zinc-300 px-6 py-3 font-medium">Try free tools</Link>
          </div>
          <p className="mt-3 text-xs text-zinc-500">No credit card required. For DTC brands, dropshippers, creative strategists and agencies.</p>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([t, d]) => (
            <div key={t} className="rounded-lg border border-zinc-200 bg-white p-5">
              <h2 className="font-semibold">{t}</h2>
              <p className="mt-2 text-sm text-zinc-600">{d}</p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
