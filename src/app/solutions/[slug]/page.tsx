import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { Figure } from "@/components/content/EntryPage";
import ResourceCard from "@/components/resources/ResourceCard";
import { FEATURES, SOLUTIONS } from "@/lib/marketing";
import { PRODUCT_LINKS } from "@/lib/nav";
import { resources } from "@/lib/resources";
import { breadcrumbLd, ldJson, ogImage } from "@/lib/seo";
import { solution } from "@/lib/solutions";

export const generateStaticParams = () => SOLUTIONS.map((p) => ({ slug: p.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = solution(slug);
  if (!p) return {};
  const title = p.metaTitle ?? `${p.name}: ${p.title}`;
  const description = p.metaDescription ?? p.lead;
  return { title, description, alternates: { canonical: `/solutions/${p.slug}` }, openGraph: { title, description, url: `/solutions/${p.slug}`, images: [ogImage(p.title, p.name)] }, twitter: { card: "summary_large_image", images: [ogImage(p.title, p.name)] } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = solution(slug);
  if (!p) notFound();
  const signup = `/login?mode=signup&next=${encodeURIComponent(p.cta[0])}`;
  const all = resources();
  const reads = (p.reads ?? []).flatMap((r) => all.filter((x) => x.href === `/${r}`));
  const features = (p.features ?? []).flatMap((f) => FEATURES.filter((x) => x.slug === f));
  const ld: object[] = [breadcrumbLd([["Home", "/"], [p.name, `/solutions/${p.slug}`]])];
  if (p.faq?.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <div className={p.hero ? "grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]" : ""}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Solutions · {p.name}</p>
            <h1 className="mt-4 max-w-4xl text-[clamp(2.2rem,5vw,4rem)] font-bold leading-[1.02] text-ink">{p.title}</h1>
            <p className="mt-5 max-w-2xl text-lg text-zinc-600">{p.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={signup} className="btn-grad rounded-full px-6 py-3 font-semibold">{p.cta[1]} →</Link>
              <Link href="/pricing" className="rounded-full border border-white/15 px-6 py-3 font-semibold transition-colors duration-150 hover:border-cyan/60 hover:text-cyan">See pricing</Link>
            </div>
            <p className="mt-3 text-xs text-zinc-500">3 free searches + 2 AI teardowns. No card required.</p>
          </div>
          {p.hero && <Figure img={p.hero} priority />}
        </div>

        {p.answer && <p className="mx-auto mt-20 max-w-3xl text-xl leading-relaxed text-ink">{p.answer}</p>}

        {p.pains ? (
          <section className="mt-20">
            <h2 className="max-w-3xl text-3xl font-semibold">{p.pains.heading}</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {p.pains.items.map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <h3 className="text-lg font-semibold">{t}</h3>
                  <p className="mt-2 text-zinc-600">{d}</p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div className="mt-14 grid gap-4 sm:grid-cols-2">
            {(p.points ?? []).map(([t, d], i) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <span className="font-display text-sm text-cyan">0{i + 1}</span>
                <h2 className="mt-2 text-xl font-semibold">{t}</h2>
                <p className="mt-2 text-zinc-600">{d}</p>
              </div>
            ))}
          </div>
        )}

        {p.steps?.length ? (
          <section className="mt-20">
            <h2 className="text-3xl font-semibold">How {p.name.toLowerCase()} use ViralOwl</h2>
            <ol className="mt-10 space-y-16">
              {p.steps.map((s, i) => (
                <li key={s.title} className="grid items-center gap-8 md:grid-cols-2">
                  <div className={i % 2 ? "md:order-2" : ""}>
                    <span className="font-display text-sm text-cyan">Step {i + 1}</span>
                    <h3 className="mt-2 text-2xl font-semibold">{s.title}</h3>
                    <p className="mt-3 text-lg leading-relaxed text-zinc-600">{s.text}</p>
                  </div>
                  {s.image && <Figure img={s.image} />}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {p.example && (
          <section className="mx-auto mt-20 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Worked example</p>
            <h2 className="mt-3 text-3xl font-semibold">{p.example.heading}</h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-zinc-700">
              {p.example.paragraphs.map((t) => <p key={t}>{t}</p>)}
            </div>
            {p.example.image && <div className="mt-8"><Figure img={p.example.image} /></div>}
          </section>
        )}

        {features.length ? (
          <section className="mt-20">
            <h2 className="text-3xl font-semibold">Features {p.name.toLowerCase()} use most</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <Link key={f.slug} href={`/features/${f.slug}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-150 hover:border-cyan/50">
                  <h3 className="font-semibold text-ink">{f.name} →</h3>
                  <p className="mt-2 text-sm text-zinc-600">{PRODUCT_LINKS.find((l) => l.href === `/features/${f.slug}`)?.desc ?? f.title}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {reads.length ? (
          <section className="mt-20">
            <h2 className="text-3xl font-semibold">Recommended reading</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reads.map((r) => <ResourceCard key={r.href} r={r} />)}
            </div>
          </section>
        ) : null}

        {p.faq?.length ? (
          <section className="mx-auto mt-20 max-w-3xl">
            <h2 className="text-3xl font-semibold">FAQ</h2>
            <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
              {p.faq.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="cursor-pointer list-none text-lg font-medium text-ink">{f.q}</summary>
                  <p className="mt-3 leading-relaxed text-zinc-600">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {p.sources?.length ? (
          <section className="mx-auto mt-14 max-w-3xl">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Sources</h2>
            <ul className="mt-3 space-y-1 text-sm text-zinc-500">
              {p.sources.map((s) => <li key={s.url}><a href={s.url} rel="nofollow noopener" target="_blank" className="underline-offset-2 hover:text-cyan hover:underline">{s.label}</a></li>)}
            </ul>
          </section>
        ) : null}

        <section className="mt-20 rounded-3xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-transparent p-10 text-center">
          <h2 className="text-3xl font-semibold">{p.title}</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={signup} className="btn-grad rounded-full px-6 py-3 font-semibold">{p.cta[1]} →</Link>
          </div>
          <p className="mt-3 text-xs text-zinc-500">3 free searches + 2 AI teardowns. No card required.</p>
        </section>

        <nav aria-label="Related" className="mt-16 border-t border-white/10 pt-8">
          <p className="text-sm font-semibold text-zinc-500">Other solutions</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SOLUTIONS.filter((x) => x.slug !== p.slug).map((x) => (
              <Link key={x.slug} href={`/solutions/${x.slug}`} className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-600 transition-colors duration-150 hover:border-cyan/50 hover:text-ink">{x.name}</Link>
            ))}
          </div>
        </nav>
      </main>
    </>
  );
}
