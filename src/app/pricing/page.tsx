import Link from "next/link";
import { ogImage } from "@/lib/seo";
import Header from "@/components/Header";
import PlanButton from "@/components/PlanButton";

const title = "Pricing";
const description = "Start free with 3 searches and 2 AI teardowns. Paid plans for media buyers, dropshippers and agencies that research ads every week.";
export const metadata = { title, description, alternates: { canonical: "/pricing" }, openGraph: { title: `${title} · ViralOwl`, description, url: "/pricing", images: [ogImage("Simple plans that grow with your testing", "Pricing")] } };

const plans = [
  { key: "", name: "Free trial", price: "$0", items: ["3 searches", "2 AI teardowns", "Unlimited briefs from your teardowns", "1 swipe board", "7-day research library", "3 YouTube audience insights a day"] },
  { key: "starter", name: "Starter", price: "$29/mo", items: ["150 searches / month", "40 AI teardowns", "Unlimited swipe boards", "Full research library history", "Audience insights from TikTok and Reels comments", "Facebook Reels search", "Shopify winning products", "Track 10 Shopify products daily", "Share links"] },
  { key: "pro", name: "Pro", price: "$59/mo", items: ["400 searches / month", "120 AI teardowns", "Track 30 Shopify products", "Media backup", "Priority sources"] },
  { key: "agency", name: "Agency", price: "$149/mo", items: ["1,200 searches / month", "400 AI teardowns", "Team workspace with shared boards", "Track 100 Shopify products", "Competitor watchlists"] },
];

export default function Pricing() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-center text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-none text-ink">Simple plans that grow with your testing</h1>
        <p className="mt-4 text-center text-zinc-600">Monthly plans, billed through Polar. Cancel anytime from billing.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {plans.map((p) => {
            const hot = p.name === "Pro";
            return (
              <div key={p.name} className={`flex flex-col rounded-[20px] p-7 ${hot ? "border border-cyan/50 bg-surface shadow-[0_0_60px_-10px_rgba(56,232,208,0.35)]" : "border border-white/10 bg-white/[0.03] backdrop-blur"}`}>
                <h2 className="flex items-center justify-between font-semibold">{p.name}{hot && <span className="eyebrow rounded-full bg-cyan/15 px-2.5 py-1 text-cyan">Most popular</span>}</h2>
                <div className={`mt-2 font-display text-4xl font-bold ${hot ? "text-grad" : "text-ink"}`}>{p.price}</div>
                <ul className={`mt-6 flex-1 space-y-2 text-zinc-600`}>{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
                {(() => {
                  const cls = `mt-6 block w-full rounded-[14px] py-3.5 text-center font-semibold transition-colors duration-150 ${hot ? "btn-grad" : "border border-white/15 hover:border-cyan/60 hover:text-cyan"}`;
                  return p.key ? <PlanButton plan={p.key} label={`Get ${p.name}`} className={cls} /> : <Link href="/login?mode=signup&next=/app" className={cls}>Start free</Link>;
                })()}
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
