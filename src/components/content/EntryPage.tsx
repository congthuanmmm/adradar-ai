import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Header from "@/components/Header";
import SeoLanding from "@/components/content/SeoLanding";
import { GROUPS, entries, entry, relatedEntries, type Group, type Img } from "@/lib/content";
import { SEO_FLOWS } from "@/lib/seoEvents";

export function Figure({ img, priority = false }: { img: Img; priority?: boolean }) {
  return (
    <figure className="mt-6">
      <Image src={img.src} alt={img.alt} width={img.width} height={img.height} priority={priority} sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full rounded-2xl border border-white/10 bg-white/[0.03]" />
      {img.caption || img.credit ? (
        <figcaption className="mt-2 text-sm text-zinc-500">
          {img.caption}
          {img.credit ? <> {img.caption ? "· " : ""}{img.creditUrl ? <a href={img.creditUrl} rel="nofollow noopener" target="_blank" className="underline-offset-2 hover:text-cyan hover:underline">{img.credit}</a> : img.credit}</> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
import { ORG_LD, abs, breadcrumbLd, ldJson, ogImage } from "@/lib/seo";
import { resources } from "@/lib/resources";
import ResourceCard from "@/components/resources/ResourceCard";

export const entryParams = (group: Group) => entries(group).map((e) => ({ slug: e.slug }));

export function entryMetadata(group: Group, slug: string): Metadata {
  const e = entry(group, slug);
  if (!e) return {};
  const url = `/${group}/${e.slug}`;
  const img = ogImage(e.title, GROUPS[group].kicker);
  return { title: e.title, description: e.description, alternates: { canonical: url }, openGraph: { type: "article", title: e.title, description: e.description, url, images: [img] }, twitter: { card: "summary_large_image", images: [img] } };
}

export function EntryPage({ group, slug }: { group: Group; slug: string }) {
  const e = entry(group, slug);
  if (!e) notFound();
  const url = `/${group}/${e.slug}`;
  const g = GROUPS[group];
  const toolFlow = group === "answers" && SEO_FLOWS.watchlist.articles.some((article) => article === slug)
    ? "watchlist"
    : group === "guides" && SEO_FLOWS.brief.articles.some((article) => article === slug) ? "brief" : null;
  const toolHref = toolFlow ? `/free-tools/${SEO_FLOWS[toolFlow].tool}?from=${slug}` : null;
  const toolLabel = toolFlow === "watchlist" ? "Look up a brand’s ads" : "Analyze a video hook";
  const ld: object[] = [
    group === "glossary"
      ? { "@context": "https://schema.org", "@type": "DefinedTerm", name: e.title, description: e.answer, url: abs(url), inDefinedTermSet: abs("/glossary") }
      : { "@context": "https://schema.org", "@type": "Article", headline: e.title, description: e.description, url: abs(url), mainEntityOfPage: abs(url), dateModified: e.updated, inLanguage: "en", image: abs(e.cover?.src ?? ogImage(e.title, g.kicker)), author: { "@id": ORG_LD["@id"] }, publisher: { "@id": ORG_LD["@id"] } },
    breadcrumbLd([["Home", "/"], [g.label, `/${group}`], [e.title, url]]),
  ];
  if (e.faq?.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: e.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  const related = relatedEntries(e);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-14">
        {toolFlow ? <SeoLanding flow={toolFlow} article={slug} /> : null}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
          <Link href="/" className="hover:text-cyan">Home</Link> / <Link href={`/${group}`} className="hover:text-cyan">{g.label}</Link>
        </nav>
        <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.2rem)] font-semibold leading-[1.08] text-ink">{e.title}</h1>
        <p className="mt-4 font-mono text-[13px] text-zinc-500">Updated <time dateTime={e.updated}>{new Date(e.updated).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</time></p>
        <p className="mt-8 text-xl leading-relaxed text-ink">{e.answer}</p>
        {e.cover ? <Figure img={e.cover} priority /> : null}
        <article className="mt-10 space-y-10">
          {e.sections.map((s, i) => (
            <section key={s.heading}>
              {i === Math.floor(e.sections.length / 2) && i > 0 ? (
                toolHref ? <Link href={toolHref} className="btn-grad mb-6 inline-block rounded-full px-5 py-2.5 font-semibold">{toolLabel}</Link> : <InlineCta />
              ) : null}
              <h2 className="text-2xl font-semibold">{s.heading}</h2>
              {s.paragraphs?.map((p) => <p key={p} className="mt-3 text-lg leading-relaxed text-zinc-700">{p}</p>)}
              {s.bullets?.length ? <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-relaxed text-zinc-700">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul> : null}
              {s.image ? <Figure img={s.image} /> : null}
            </section>
          ))}
          {e.table ? (
            <>
            <div className="space-y-3 sm:hidden">
              {e.table.rows.map((r) => (
                <dl key={r[0]} className="rounded-2xl border border-white/10 p-4 text-sm">
                  <dt className="font-semibold text-ink">{r[0]}</dt>
                  {r.slice(1).map((c, i) => <dd key={i} className="mt-1 text-zinc-600"><span className="text-zinc-500">{e.table!.columns[i + 1]}: </span>{c}</dd>)}
                </dl>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border border-white/10 sm:block">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-white/[0.04]"><tr>{e.table.columns.map((c) => <th key={c} className="px-4 py-3 font-semibold">{c}</th>)}</tr></thead>
                <tbody>{e.table.rows.map((r) => <tr key={r[0]} className="border-t border-white/10">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i ? "text-zinc-600" : "font-medium"}`}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
            </>
          ) : null}
          {e.faq?.length ? (
            <section>
              <h2 className="text-2xl font-semibold">FAQ</h2>
              <div className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10">
                {e.faq.map((f) => (
                  <details key={f.q} className="group p-5">
                    <summary className="cursor-pointer list-none font-medium text-ink">{f.q}</summary>
                    <p className="mt-2 leading-relaxed text-zinc-600">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
          {e.sources?.length ? (
            <section>
              <h2 className="text-lg font-semibold">Sources</h2>
              <ul className="mt-2 space-y-1 text-sm">{e.sources.map((s) => <li key={s.url}><a href={s.url} rel="nofollow noopener" target="_blank" className="text-zinc-500 underline-offset-2 hover:text-cyan hover:underline">{s.label}</a></li>)}</ul>
            </section>
          ) : null}
        </article>
        {toolHref ? (
          <Link href={toolHref} className="btn-grad mt-14 inline-block rounded-full px-5 py-2.5 font-semibold">{toolLabel}</Link>
        ) : <div className="mt-14 rounded-2xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-magenta/10 p-7">
          <h2 className="text-xl font-semibold">Try it on your product</h2>
          <p className="mt-1 text-zinc-600">3 free searches + 2 AI teardowns. No card required.</p>
          <Link href="/login?mode=signup&next=/app" className="btn-grad mt-4 inline-block rounded-full px-5 py-2.5 font-semibold">Start free →</Link>
        </div>}
        {related.length ? (
          <div className="mt-12">
            <p className="eyebrow text-zinc-500">Related</p>
            <ul className="mt-3 space-y-2">{related.map((r) => <li key={r.href}><Link href={r.href} className="text-ink hover:text-cyan">{r.title}</Link></li>)}</ul>
          </div>
        ) : null}
      </main>
    </>
  );
}

export function GroupIndex({ group }: { group: Group }) {
  const g = GROUPS[group];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([{ "@context": "https://schema.org", "@type": group === "glossary" ? "DefinedTermSet" : "CollectionPage", name: `${g.label} · ViralOwl`, url: abs(`/${group}`), description: g.intro }, breadcrumbLd([["Home", "/"], [g.label, `/${group}`]])]) }} />
        <Link href="/resources" className="eyebrow text-cyan hover:underline">Resources</Link>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.05] text-ink">{g.label}</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">{g.intro}</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {resources([group]).map((r) => <ResourceCard key={r.href} r={r} />)}
        </div>
      </main>
    </>
  );
}

export function groupMetadata(group: Group): Metadata {
  const g = GROUPS[group];
  const img = ogImage(g.label, "ViralOwl");
  return { title: g.label, description: g.intro, alternates: { canonical: `/${group}` }, openGraph: { title: `${g.label} · ViralOwl`, description: g.intro, url: `/${group}`, images: [img] } };
}

function InlineCta() {
  return (
    <aside className="relative mb-10 overflow-hidden rounded-[22px] border border-white/10 bg-surface p-8 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(56,232,208,0.16),transparent)]" />
      <p className="eyebrow relative text-cyan">Try ViralOwl free</p>
      <p className="relative mx-auto mt-3 max-w-md text-2xl font-semibold leading-tight text-ink">Find running ads and 7-day viral videos for your product</p>
      <Link href="/login?mode=signup&next=/app" className="btn-grad relative mt-5 inline-block rounded-full px-7 py-3.5 font-semibold">Start free →</Link>
      <p className="relative mt-3 text-xs text-zinc-500">3 free searches + 2 AI teardowns. No card required.</p>
    </aside>
  );
}
