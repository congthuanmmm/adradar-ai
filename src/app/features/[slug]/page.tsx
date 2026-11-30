import { notFound } from "next/navigation";
import PageView from "@/components/marketing/PageView";
import { FEATURES } from "@/lib/marketing";
import { breadcrumbLd, ldJson, ogImage } from "@/lib/seo";

export const generateStaticParams = () => FEATURES.map((p) => ({ slug: p.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = FEATURES.find((x) => x.slug === slug);
  if (!p) return {};
  const title = `${p.name}: ${p.title}`;
  return { title, description: p.lead, alternates: { canonical: `/features/${p.slug}` }, openGraph: { title, description: p.lead, url: `/features/${p.slug}`, images: [ogImage(p.title, p.name)] }, twitter: { card: "summary_large_image", images: [ogImage(p.title, p.name)] } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = FEATURES.find((x) => x.slug === slug);
  if (!p) notFound();
  const crumbs = breadcrumbLd([["Home", "/"], [p.name, `/features/${p.slug}`]]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbs) }} />
      <PageView page={p} kicker="Product" related={FEATURES.filter((x) => x.slug !== p.slug).map((x) => ({ href: `/features/${x.slug}`, label: x.name }))} />
    </>
  );
}
