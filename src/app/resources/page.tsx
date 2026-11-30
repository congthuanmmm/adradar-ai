import Link from "next/link";
import Header from "@/components/Header";
import ResourceCard from "@/components/resources/ResourceCard";
import ResourceGrid from "@/components/resources/ResourceGrid";
import { GROUPS } from "@/lib/content";
import { FEATURED, TOPICS, resources } from "@/lib/resources";
import { abs, breadcrumbLd, ldJson, ogImage } from "@/lib/seo";

const title = "Ad Research Resources: Guides, Answers, Glossary and Tool Comparisons";
const description = "Playbooks, direct answers, definitions and honest tool comparisons for media buyers, dropshippers, agencies and creative teams researching ads and viral videos.";
export const metadata = { title, description, alternates: { canonical: "/resources" }, openGraph: { title, description, url: "/resources", images: [ogImage("Resources", "ViralOwl")] } };

const SECTIONS = [
  ["/guides", GROUPS.guides.label, "Step-by-step playbooks with templates"],
  ["/answers", GROUPS.answers.label, "Direct answers to common questions"],
  ["/glossary", GROUPS.glossary.label, "Ad and short-video terms explained"],
  ["/compare", GROUPS.compare.label, "ViralOwl vs other research tools"],
  ["/trends", "Weekly trends", "Breakout videos by niche, updated weekly"],
] as const;

export default function Resources() {
  const all = resources();
  const featured = all.find((r) => r.href === `/${FEATURED}`) ?? all[0];
  const rest = all.filter((r) => r !== featured);
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "ViralOwl Resources", url: abs("/resources"), description, hasPart: all.map((r) => ({ "@type": "Article", headline: r.title, url: abs(r.href) })) };
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([ld, breadcrumbLd([["Home", "/"], ["Resources", "/resources"]])]) }} />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Resources</p>
        <h1 className="mt-4 max-w-3xl text-[clamp(2.2rem,5vw,4rem)] font-bold leading-[1.02]">Learn ad research that works</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">{all.length} playbooks, answers, definitions and comparisons for finding winning products, reading competitor ads and briefing better creatives.</p>
        <nav aria-label="Resource sections" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SECTIONS.map(([href, label, desc]) => (
            <Link key={href} href={href} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors duration-150 hover:border-cyan/50">
              <span className="block font-semibold text-ink">{label} →</span>
              <span className="mt-1 hidden text-xs text-zinc-500 sm:block">{desc}</span>
            </Link>
          ))}
        </nav>
        {featured && (
          <section aria-labelledby="featured" className="mt-12">
            <h2 id="featured" className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Start here</h2>
            <div className="mt-4"><ResourceCard r={featured} large /></div>
          </section>
        )}
        <section aria-labelledby="browse" className="mt-14">
          <h2 id="browse" className="text-2xl font-semibold">Browse everything</h2>
          <ResourceGrid items={rest} topics={TOPICS} types={["Guide", "Answer", "Comparison", "Glossary"]} />
        </section>
      </main>
    </>
  );
}
