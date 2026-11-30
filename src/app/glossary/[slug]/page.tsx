import { EntryPage, entryMetadata, entryParams } from "@/components/content/EntryPage";

export const generateStaticParams = () => entryParams("glossary");
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return entryMetadata("glossary", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <EntryPage group="glossary" slug={(await params).slug} />;
}
