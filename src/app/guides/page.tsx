import Link from "next/link";
import Header from "@/components/Header";
import ResourceCard from "@/components/resources/ResourceCard";
import { GROUPS } from "@/lib/content";
import { resources } from "@/lib/resources";
import { abs, breadcrumbLd, ldJson, ogImage } from "@/lib/seo";

const title = "Ad Research Guides for Media Buyers and Dropshippers";
const description = "Step-by-step playbooks for product research, competitor ad reviews, creative testing, hooks and briefs for UGC creators.";
export const metadata = { title, description, alternates: { canonical: "/guides" }, openGraph: { title, description, url: "/guides", images: [ogImage(title)] } };

export default function Guides() {
  const list = resources(["guides"]);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Guides · ViralOwl", url: abs("/guides"), description }, breadcrumbLd([["Home", "/"], ["Resources", "/resources"], ["Guides", "/guides"]])]) }} />
        <Link href="/resources" className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan hover:underline">Resources</Link>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.05] text-ink">{GROUPS.guides.label}</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">{GROUPS.guides.intro}</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => <ResourceCard key={r.href} r={r} />)}
        </div>
      </main>
    </>
  );
}
