import { EntryPage, entryMetadata, entryParams } from "@/components/content/EntryPage";

export const generateStaticParams = () => entryParams("compare");
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return entryMetadata("compare", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <EntryPage group="compare" slug={(await params).slug} />;
}
