import Link from "next/link";
import Header from "@/components/Header";

export const metadata = { title: "Pricing" };

const plans = [
  { name: "Free trial", price: "$0", items: ["3 searches", "2 AI teardowns", "Unlimited briefs from your teardowns", "1 swipe board"] },
  { name: "Starter", price: "$29/mo", items: ["150 searches / month", "40 AI teardowns", "Unlimited swipe boards", "Share links"] },
  { name: "Pro", price: "$59/mo", items: ["400 searches / month", "120 AI teardowns", "Media backup", "Priority sources"] },
  { name: "Agency", price: "$149/mo", items: ["1,200 searches / month", "400 AI teardowns", "Team seats (soon)", "Watchlists (soon)"] },
];

export default function Pricing() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-center text-[clamp(2.5rem,5vw,4.5rem)] font-bold leading-none text-ink">Simple plans that grow with your testing</h1>
        <p className="mt-4 text-center text-zinc-600">Paid plans are launching soon. Start with the free trial today.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {plans.map((p) => {
            const hot = p.name === "Pro";
            return (
              <div key={p.name} className={`flex flex-col rounded-2xl p-6 ${hot ? "bg-ink text-white" : "border border-zinc-200 bg-white"}`}>
                <h2 className="font-semibold">{p.name}</h2>
                <div className={`mt-2 font-display text-4xl font-bold ${hot ? "text-signal" : "text-ink"}`}>{p.price}</div>
                <ul className={`mt-6 flex-1 space-y-2 ${hot ? "text-zinc-300" : "text-zinc-600"}`}>{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
                <Link href={p.price === "$0" ? "/login?mode=signup&next=/app" : "/app"} className={`mt-6 block rounded-lg py-2.5 text-center font-medium transition-colors duration-150 ${hot ? "bg-signal text-ink hover:bg-white" : "bg-ink text-white hover:bg-ink-soft"}`}>{p.price === "$0" ? "Start free" : "Join waitlist"}</Link>
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
