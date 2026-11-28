import Link from "next/link";
import Header from "@/components/Header";

export const metadata = { title: "Pricing" };

const plans = [
  { name: "Free trial", price: "$0", items: ["5 searches", "3 AI teardowns", "Unlimited briefs from your teardowns", "1 swipe board"] },
  { name: "Starter", price: "$29/mo", items: ["150 searches / month", "40 AI teardowns", "Unlimited swipe boards", "Share links"] },
  { name: "Pro", price: "$59/mo", items: ["400 searches / month", "120 AI teardowns", "Media backup", "Priority sources"] },
  { name: "Agency", price: "$149/mo", items: ["1,200 searches / month", "400 AI teardowns", "Team seats (soon)", "Watchlists (soon)"] },
];

export default function Pricing() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-center text-3xl font-bold">Pricing</h1>
        <p className="mt-2 text-center text-sm text-zinc-500">Paid plans are launching soon. Start with the free trial today.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {plans.map((p) => (
            <div key={p.name} className="rounded-lg border border-zinc-200 bg-white p-5">
              <h2 className="font-semibold">{p.name}</h2>
              <div className="mt-1 text-2xl font-bold">{p.price}</div>
              <ul className="mt-4 space-y-1 text-sm text-zinc-600">{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
              <Link href="/app" className="mt-5 block rounded-md bg-indigo-600 py-2 text-center text-sm font-medium text-white">{p.price === "$0" ? "Start free" : "Join waitlist"}</Link>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
