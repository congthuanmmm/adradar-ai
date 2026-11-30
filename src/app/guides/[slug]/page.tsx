import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { EntryPage, entryMetadata, entryParams } from "@/components/content/EntryPage";
import { entry } from "@/lib/content";
import { legacyGuides } from "@/lib/resources";
import { SITE_URL } from "@/lib/site";
import { ORG_LD, breadcrumbLd, ldJson, ogImage } from "@/lib/seo";

export const generateStaticParams = () => [...legacyGuides().map((g) => ({ slug: g.slug })), ...entryParams("guides")];
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (entry("guides", slug)) return entryMetadata("guides", slug);
  const g = legacyGuides().find((x) => x.slug === slug);
  if (!g) return {};
  return { title: g.title, description: g.desc, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.desc, url: `/guides/${g.slug}`, images: [ogImage(g.title, "Guide")] }, twitter: { card: "summary_large_image", images: [ogImage(g.title, "Guide")] } };
}

export default async function Guide({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (entry("guides", slug)) return <EntryPage group="guides" slug={slug} />;
  const g = legacyGuides().find((x) => x.slug === slug);
  if (!g) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.desc, url: `${SITE_URL}/guides/${g.slug}`, inLanguage: "en", image: `${SITE_URL}${ogImage(g.title, "Guide")}`, mainEntityOfPage: `${SITE_URL}/guides/${g.slug}`, author: { "@id": ORG_LD["@id"] }, publisher: { "@id": ORG_LD["@id"] } };
  const crumbs = breadcrumbLd([["Home", "/"], ["Guides", "/guides"], [g.title, `/guides/${g.slug}`]]);
  const next = legacyGuides().filter((x) => x.slug !== g.slug).slice(0, 3);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([ld, crumbs]) }} />
        <Link href="/guides" className="text-sm text-zinc-500 hover:text-cyan">← All guides</Link>
        <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.05]">{g.title}</h1>
        <p className="mt-3 text-zinc-500">{g.minutes} min read</p>
        <article className="mt-10 space-y-10">
          {g.body.map(([h, ps]) => (
            <section key={h}>
              <h2 className="text-2xl font-semibold">{h}</h2>
              {ps.length > 2 ? (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-relaxed text-zinc-700">{ps.map((p) => <li key={p}>{p}</li>)}</ul>
              ) : (
                ps.map((p) => <p key={p} className="mt-3 text-lg leading-relaxed text-zinc-700">{p}</p>)
              )}
            </section>
          ))}
        </article>
        <div className="mt-14 rounded-2xl border border-white/10 bg-gradient-to-br from-cyan/10 via-violet/10 to-magenta/10 p-7">
          <h2 className="text-xl font-semibold">Try it on your product</h2>
          <p className="mt-1 text-zinc-600">3 free searches + 2 AI teardowns. No card required.</p>
          <Link href="/login?mode=signup&next=/app" className="btn-grad mt-4 inline-block rounded-full px-5 py-2.5 font-semibold">Start free →</Link>
        </div>
        <div className="mt-12">
          <p className="text-sm font-semibold text-zinc-500">Keep reading</p>
          <ul className="mt-3 space-y-2">{next.map((n) => <li key={n.slug}><Link href={`/guides/${n.slug}`} className="text-ink hover:text-cyan">{n.title}</Link></li>)}</ul>
        </div>
      </main>
    </>
  );
}
