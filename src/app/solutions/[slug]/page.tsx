import { notFound } from "next/navigation";
import PageView from "@/components/marketing/PageView";
import { SOLUTIONS } from "@/lib/marketing";

export const generateStaticParams = () => SOLUTIONS.map((p) => ({ slug: p.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = SOLUTIONS.find((x) => x.slug === slug);
  if (!p) return {};
  const title = `${p.name}: ${p.title}`;
  return { title, description: p.lead, alternates: { canonical: `/solutions/${p.slug}` }, openGraph: { title, description: p.lead, url: `/solutions/${p.slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = SOLUTIONS.find((x) => x.slug === slug);
  if (!p) notFound();
  return <PageView page={p} kicker="Solutions" related={SOLUTIONS.filter((x) => x.slug !== p.slug).map((x) => ({ href: `/solutions/${x.slug}`, label: x.name }))} />;
}
