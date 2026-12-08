"use client";

import Link from "next/link";
import { useState } from "react";
import PlanButton from "@/components/PlanButton";
import type { BillingInterval } from "@/lib/billing";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const formatPrice = (amount: number) => usd.format(amount);

const plans = [
  { key: "", name: "Free trial", price: 0, items: ["3 searches", "2 AI teardowns", "Unlimited briefs from your teardowns", "1 swipe board", "7-day research library", "3 YouTube audience insights a day"] },
  { key: "starter", name: "Starter", price: 29, items: ["150 searches / month", "40 AI teardowns", "Unlimited swipe boards", "Full research library history", "Audience insights from TikTok and Reels comments", "Facebook Reels search", "Shopify winning products", "Track 10 Shopify products daily", "Share links"] },
  { key: "pro", name: "Pro", price: 59, items: ["400 searches / month", "120 AI teardowns", "Track 30 Shopify products", "Media backup", "Priority sources"] },
  { key: "agency", name: "Agency", price: 149, items: ["1,200 searches / month", "400 AI teardowns", "Team workspace with shared boards", "Track 100 Shopify products", "Competitor watchlists"] },
];

export default function PricingPlans({ showYearly, initialInterval }: { showYearly: boolean; initialInterval: BillingInterval }) {
  const [interval, setInterval] = useState(initialInterval);
  const yearly = interval === "year";
  return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-center text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-none text-ink">Simple plans that grow with your testing</h1>
        <p className="mt-4 text-center text-zinc-600">Prices in USD, excluding tax. VAT or sales tax for your country is added at checkout. Billed through Polar; manage or cancel anytime in billing.</p>
        {showYearly && (
          <div role="group" aria-label="Billing interval" className="mx-auto mt-7 flex w-fit items-center gap-1 rounded-full border border-white/15 bg-surface p-1">
            {(["month", "year"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={interval === value} onClick={() => setInterval(value)} className="rounded-full px-3 py-2 text-sm text-zinc-600 aria-pressed:bg-white/10 aria-pressed:text-ink sm:px-4">
                {value === "month" ? "Monthly" : "Yearly"}
                {value === "year" && <span className="ml-2 rounded-full bg-cyan/15 px-2 py-0.5 text-xs font-semibold text-cyan">2 months free</span>}
              </button>
            ))}
          </div>
        )}
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {plans.map((p) => {
            const hot = p.name === "Pro";
            const price = yearly ? p.price * 10 : p.price;
            const button = `mt-6 block w-full rounded-[14px] py-3.5 text-center font-semibold transition-colors duration-150 ${hot ? "btn-grad" : "border border-white/15 hover:border-cyan/60 hover:text-cyan"}`;
            return (
              <div key={p.name} className={`flex flex-col rounded-[20px] p-7 ${hot ? "border border-cyan/50 bg-surface shadow-[0_0_60px_-10px_rgba(56,232,208,0.35)]" : "border border-white/10 bg-white/[0.03] backdrop-blur"}`}>
                <h2 className="flex items-center justify-between font-semibold">{p.name}{hot && <span className="eyebrow rounded-full bg-cyan/15 px-2.5 py-1 text-cyan">Most popular</span>}</h2>
                <div className={`mt-2 font-display text-4xl font-bold ${hot ? "text-grad" : "text-ink"}`}>{formatPrice(price)}{price > 0 && <span className="text-lg font-medium">/{yearly ? "yr" : "mo"}</span>}</div>
                {yearly && price > 0 && <p className="mt-2 text-sm text-zinc-600">{formatPrice(price / 12)}/mo equivalent, billed yearly</p>}
                <ul className={`mt-6 flex-1 space-y-2 text-zinc-600`}>{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
                {p.key ? <PlanButton plan={p.key} interval={interval} label={`Get ${p.name}`} className={button} /> : <Link href="/login?mode=signup&next=/app" className={button}>Start free</Link>}
              </div>
            );
          })}
        </div>
      </main>
  );
}
