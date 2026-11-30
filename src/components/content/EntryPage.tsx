import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Header from "@/components/Header";
import { GROUPS, entries, entry, relatedEntries, type Group, type Img } from "@/lib/content";

function Figure({ img, priority = false }: { img: Img; priority?: boolean }) {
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

export const entryParams = (group: Group) => entries(group).map((e) => ({ slug: e.slug }));

export function entryMetadata(group: Group, slug: string): Metadata {
  const e = entry(group, slug);
  if (!e) return {};
  const url = `/${group}/${e.slug}`;
  const img = e.cover?.src ?? ogImage(e.title, GROUPS[group].kicker);
  return { title: e.title, description: e.description, alternates: { canonical: url }, openGraph: { type: "article", title: e.title, description: e.description, url, images: [img] }, twitter: { card: "summary_large_image", images: [img] } };
}

export function EntryPage({ group, slug }: { group: Group; slug: string }) {
  const e = entry(group, slug);
  if (!e) notFound();
  const url = `/${group}/${e.slug}`;
  const g = GROUPS[group];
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
          <Link href="/" className="hover:text-cyan">Home</Link> / <Link href={`/${group}`} className="hover:text-cyan">{g.label}</Link>
        </nav>
        <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.2rem)] font-semibold leading-[1.08] text-ink">{e.title}</h1>
        <p className="mt-3 text-sm text-zinc-500">Updated <time dateTime={e.updated}>{new Date(e.updated).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</time></p>
        <div className="mt-8 rounded-2xl border border-cyan/30 bg-cyan/[0.06] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Short answer</p>
          <p className="mt-2 text-lg leading-relaxed text-ink">{e.answer}</p>
        </div>
        {e.cover ? <Figure img={e.cover} priority /> : null}
        <article className="mt-10 space-y-10">
          {e.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-2xl font-semibold">{s.heading}</h2>
              {s.paragraphs?.map((p) => <p key={p} className="mt-3 text-lg leading-relaxed text-zinc-700">{p}</p>)}
              {s.bullets?.length ? <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-relaxed text-zinc-700">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul> : null}
              {s.image ? <Figure img={s.image} /> : null}
            </section>
          ))}
          {e.table ? (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-white/[0.04]"><tr>{e.table.columns.map((c) => <th key={c} className="px-4 py-3 font-semibold">{c}</th>)}</tr></thead>
                <tbody>{e.table.rows.map((r) => <tr key={r[0]} className="border-t border-white/10">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i ? "text-zinc-600" : "font-medium"}`}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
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
        <div className="mt-14 rounded-2xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-magenta/10 p-7">
          <h2 className="text-xl font-semibold">Try it on your product</h2>
          <p className="mt-1 text-zinc-600">3 free searches + 2 AI teardowns. No card required.</p>
          <Link href="/login?mode=signup&next=/app" className="btn-grad mt-4 inline-block rounded-full px-5 py-2.5 font-semibold">Start free →</Link>
        </div>
        {related.length ? (
          <div className="mt-12">
            <p className="text-sm font-semibold text-zinc-500">Related</p>
            <ul className="mt-3 space-y-2">{related.map((r) => <li key={`${r.group}/${r.slug}`}><Link href={`/${r.group}/${r.slug}`} className="text-ink hover:text-cyan">{r.title}</Link></li>)}</ul>
          </div>
        ) : null}
      </main>
    </>
  );
}

export function GroupIndex({ group }: { group: Group }) {
  const g = GROUPS[group];
  const list = entries(group);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([{ "@context": "https://schema.org", "@type": group === "glossary" ? "DefinedTermSet" : "CollectionPage", name: `${g.label} · ViralOwl`, url: abs(`/${group}`), description: g.intro }, breadcrumbLd([["Home", "/"], [g.label, `/${group}`]])]) }} />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">{g.label}</p>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.05] text-ink">{g.label}</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">{g.intro}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {list.map((e) => (
            <Link key={e.slug} href={`/${group}/${e.slug}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-150 hover:border-cyan/50">
              <h2 className="text-lg font-semibold text-ink">{e.title}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{e.answer}</p>
            </Link>
          ))}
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
