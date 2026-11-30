import Header from "@/components/Header";
import HookAnalyzer from "@/components/free/HookAnalyzer";
import { Faq, ToolHeader } from "@/components/free/shared";
import { FAQ } from "@/app/free-tools/faq";
import { ogImage } from "@/lib/seo";

const title = "Free Video Hook Analyzer for TikTok & YouTube Shorts";
const description = "Paste a TikTok or YouTube Shorts link and get an AI breakdown of the first 3 seconds";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/free-tools/hook-analyzer" },
  openGraph: { title, description, url: "/free-tools/hook-analyzer", images: [ogImage(title)] },
  twitter: { card: "summary_large_image", title, description, images: [ogImage(title)] },
};

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <ToolHeader emoji=" visual and spoken hook, hook score, views per day and engagement rate." title="🧐" subtitle="Hook Analyzer:Paste a TikTok or YouTube Shorts link. AI watches the first 3 seconds and tells you why it stops the scroll." />
        <HookAnalyzer />
        <Faq items={FAQ["hook-analyzer"]} />
      </main>
    </>
  );
}
