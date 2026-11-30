import { EntryPage, entryMetadata, entryParams } from "@/components/content/EntryPage";

export const generateStaticParams = () => entryParams("answers");
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return entryMetadata("answers", (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <EntryPage group="answers" slug={(await params).slug} />;
}
