import Header from "@/components/Header";
import SeoLanding from "@/components/content/SeoLanding";
import HookAnalyzer from "@/components/free/HookAnalyzer";
import { Faq, ToolHeader } from "@/components/free/shared";
import { FAQ } from "@/app/free-tools/faq";
import { ogImage } from "@/lib/seo";

const title = "Free Video Hook Analyzer for TikTok & YouTube Shorts";
const description = "Analyze the first 3 seconds of a TikTok or YouTube Short and get a rewrite you can use in a UGC brief.";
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
        <SeoLanding flow="brief" />
        <ToolHeader emoji="🎬" title="Hook Analyzer" subtitle="Paste a TikTok or YouTube Shorts link to get an analysis of the first 3 seconds." />
        <HookAnalyzer />
        <Faq items={FAQ["hook-analyzer"]} />
      </main>
    </>
  );
}
