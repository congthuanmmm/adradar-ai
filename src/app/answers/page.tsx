import { GroupIndex, groupMetadata } from "@/components/content/EntryPage";

export const metadata = groupMetadata("answers");

export default function Page() {
  return <GroupIndex group="answers" />;
}
