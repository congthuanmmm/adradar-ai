import { GroupIndex, groupMetadata } from "@/components/content/EntryPage";

export const metadata = groupMetadata("glossary");

export default function Page() {
  return <GroupIndex group="glossary" />;
}
