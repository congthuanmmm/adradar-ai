import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { CASE_STUDIES } from "@/lib/caseStudies";

export const dynamicParams = false;
export const generateStaticParams = () => CASE_STUDIES.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = CASE_STUDIES.find((x) => x.slug === slug);
  return c ? { title: `${c.product} case study`, description: c.summary, alternates: { canonical: `/case-studies/${c.slug}` } } : {};
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = CASE_STUDIES.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-12">
        <Link href="/case-studies" className="text-sm text-zinc-500 hover:text-ink">‹ All case studies</Link>
        <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_300px]">
          <article>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">{c.category} · scanned {c.scanned}</p>
            <h1 className="mt-3 text-[clamp(2rem,4.5vw,3.25rem)] font-[470] leading-[1.05]">{c.title}</h1>
            <p className="mt-5 text-lg text-zinc-600">{c.summary}</p>
            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-4">
              {c.metrics.map((m) => (
                <div key={m.label} className="bg-paper p-5">
                  <dt className="text-xs text-zinc-500">{m.label}</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">{m.value}</dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-14 text-2xl font-semibold">What AdRadar found</h2>
            <ul className="mt-5 space-y-4">
              {c.findings.map((f) => <li key={f} className="flex gap-3 text-zinc-700"><span aria-hidden className="text-cyan">✓</span>{f}</li>)}
            </ul>
            <h2 className="mt-14 text-2xl font-semibold">The viral video</h2>
            <div className="mt-5 grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-[180px_1fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.imageAlt} className="aspect-[9/12] w-full rounded-xl object-cover" />
              <div>
                <p className="text-sm text-zinc-500">{c.video.platform} · {c.video.creator} · {c.video.posted}</p>
                <p className="mt-2 text-3xl font-semibold">{c.video.views} views</p>
                <p className="mt-4 text-xs text-zinc-500">Hook</p>
                <p className="mt-1 text-lg">“{c.video.hook}”</p>
                {c.video.url && <a href={c.video.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-cyan hover:underline">Open video ›</a>}
              </div>
            </div>
            <h2 className="mt-14 text-2xl font-semibold">Ads still running</h2>
            <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
              {c.ads.map((a) => (
                <li key={a.url} className="flex items-center justify-between gap-4 py-4">
                  <span>{a.page}</span>
                  <span className="flex items-center gap-4 text-sm">
                    <span className="tabular-nums text-zinc-600">{a.days} days</span>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-cyan hover:underline">Ad Library ›</a>
                  </span>
                </li>
              ))}
            </ul>
            <h2 className="mt-14 text-2xl font-semibold">What we would shoot next</h2>
            <ol className="mt-5 list-decimal space-y-3 pl-5 text-zinc-700">
              {c.play.map((p) => <li key={p}>{p}</li>)}
            </ol>
            <p className="mt-10 text-xs text-zinc-500">Days running and view counts are public data at scan time. AdRadar does not see ad spend, revenue or ROAS.</p>
          </article>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-xs uppercase tracking-wider text-zinc-500">Search used</p>
              <p className="mt-2 font-mono text-sm">“{c.query}”</p>
              <p className="mt-6 text-sm text-zinc-600">Run the same search on your product. 3 searches free, no card.</p>
              <Link href={`/login?mode=signup&next=${encodeURIComponent(`/app?q=${c.query}`)}`} className="btn-grad mt-4 block rounded-full px-5 py-3 text-center text-sm font-semibold">Try this search</Link>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
