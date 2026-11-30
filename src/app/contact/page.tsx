import Link from "next/link";
import Header from "@/components/Header";
import { LEGAL } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Contact ViralOwl";
const description = "Email ViralOwl support, sales, privacy or security, or use the support form. We aim to reply within 1 business day.";
export const metadata = { title, description, alternates: { canonical: "/contact" }, openGraph: { title, description, url: "/contact", images: [ogImage(title)] } };

const TOPICS: [string, string, string][] = [
  ["Support and billing", "Questions about searches, credits, teams or your plan.", "Support"],
  ["Sales and partnerships", "Agency or team plans, integrations and partnerships.", "Sales"],
  ["Privacy and data requests", "Access, export or deletion of your data, and content removal requests from creators.", "Data request"],
  ["Security", "Report a vulnerability. See the Security page for our disclosure process.", "Security"],
];

export default function Contact() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <p className="eyebrow text-cyan">Company</p>
        <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] text-ink">Contact us</h1>
        <p className="mt-5 max-w-2xl text-lg text-zinc-600">Email <a href={`mailto:${LEGAL.email}`} className="text-cyan hover:underline">{LEGAL.email}</a> or use the <Link href="/support#contact" className="text-cyan hover:underline">support form</Link>. We aim to reply within <strong className="text-ink">1 business day</strong>.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {TOPICS.map(([t, d, s]) => (
            <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-xl font-semibold">{t}</h2>
              <p className="mt-2 text-zinc-600">{d}</p>
              <a href={`mailto:${LEGAL.email}?subject=${encodeURIComponent(s)}`} className="mt-4 inline-block text-sm font-medium text-cyan [overflow-wrap:anywhere] hover:underline">{LEGAL.email} →</a>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-2xl border border-white/10 p-6 text-zinc-600">
          <h2 className="text-xl font-semibold text-ink">Before you write</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Many answers are in <Link href="/support" className="text-cyan hover:underline">Support &amp; FAQ</Link> and the <Link href="/guides" className="text-cyan hover:underline">guides</Link>.</li>
            <li>Check <Link href="/status" className="text-cyan hover:underline">Status</Link> if search or AI feels slow.</li>
            <li>For account requests, write from the email on your account so we can verify it is you.</li>
          </ul>
          <p className="mt-4 text-sm text-zinc-500">{LEGAL.entity} is operated by {LEGAL.operator}, {LEGAL.country}.</p>
        </div>
      </main>
    </>
  );
}
