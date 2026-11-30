import Link from "next/link";
import Header from "@/components/Header";
import ContactForm from "@/components/marketing/ContactForm";
import { FAQ } from "@/lib/faq";
import { ldJson, ogImage } from "@/lib/seo";

const title = "Support and FAQ";
const description = "Answers to common questions about ViralOwl data sources, credits, teams and the API, plus a contact form for our team.";
export const metadata = { title, description, alternates: { canonical: "/support" }, openGraph: { title, description, url: "/support", images: [ogImage(title)] } };

export default function Support() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-6xl gap-14 px-4 py-14 lg:grid-cols-[1.2fr_1fr]">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Support</p>
          <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">How can we help?</h1>
          <p className="mt-4 text-zinc-600">New here? Start with the <Link href="/guides" className="text-cyan hover:underline">guides</Link>.</p>
          <div className="mt-8 divide-y divide-white/10 rounded-2xl border border-white/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">{q}<span aria-hidden className="text-cyan transition-transform group-open:rotate-45">+</span></span>
                </summary>
                <p className="mt-2 text-zinc-600">{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="contact" className="scroll-mt-24">
          <h2 className="text-2xl font-semibold">Contact us</h2>
          <p className="mt-2 text-zinc-600">Questions, bugs or data requests. We read every message.</p>
          <div className="mt-6"><ContactForm /></div>
        </section>
      </main>
    </>
  );
}
