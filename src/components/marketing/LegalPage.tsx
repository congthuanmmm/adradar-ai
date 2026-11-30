import Header from "@/components/Header";
import { ldJson } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** Long-form page with a table of contents and anchored sections (policies, security, about). */
export default function LegalPage({ eyebrow, title, intro, updated, path, sections, toc = true }: { eyebrow: string; title: string; intro?: React.ReactNode; updated?: string; path: string; sections: LegalSection[]; toc?: boolean }) {
  const ld = { "@context": "https://schema.org", "@type": "WebPage", name: title, url: `${SITE_URL}${path}`, ...(updated ? { dateModified: updated } : {}) };
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <p className="eyebrow text-cyan">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] text-ink">{title}</h1>
        {updated && <p className="mt-4 text-sm text-zinc-500">Last updated: <time dateTime={updated}>{fmt(updated)}</time></p>}
        {intro && <div className="mt-5 max-w-3xl text-lg text-zinc-600">{intro}</div>}
        <div className={`mt-12 grid gap-10 ${toc ? "lg:grid-cols-[230px_minmax(0,1fr)]" : ""}`}>
          {toc && (
            <nav aria-label="On this page" className="h-max rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm lg:sticky lg:top-24">
              <p className="font-semibold text-ink">On this page</p>
              <ol className="mt-3 space-y-2">
                {sections.map((s, i) => (
                  <li key={s.id}><a href={`#${s.id}`} className="text-zinc-600 transition-colors duration-150 hover:text-cyan">{i + 1}. {s.title}</a></li>
                ))}
              </ol>
            </nav>
          )}
          <div className="min-w-0 max-w-3xl space-y-12 leading-relaxed text-zinc-600 [overflow-wrap:anywhere] [&_a]:text-cyan [&_a:hover]:underline [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-ink [&_li]:mt-1.5 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="font-display text-2xl font-semibold text-ink">{toc ? `${i + 1}. ` : ""}{s.title}</h2>
                {s.body}
              </section>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
