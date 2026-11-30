import Header from "@/components/Header";
import HookGenerator from "@/components/free/HookGenerator";
import { Faq, ToolHeader } from "@/components/free/shared";
import { FAQ } from "@/app/free-tools/faq";
import { ogImage } from "@/lib/seo";

const title = "Free AI Hook Generator for TikTok & Meta Ads";
const description = "Generate 10 scroll-stopping video ad hooks, 3 marketing angles and ready-to-use ad copy for any product. Free, no signup.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/free-tools/hook-generator" },
  openGraph: { title, description, url: "/free-tools/hook-generator", images: [ogImage(title)] },
  twitter: { card: "summary_large_image", title, description, images: [ogImage(title)] },
};

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <ToolHeader emoji="🪝" title="AI Hook Generator" subtitle="Type a product. Get 10 scroll-stopping hooks for TikTok, Reels and Shorts, plus 3 angles and ad copy." />
        <HookGenerator />
        <Faq items={FAQ["hook-generator"]} />
      </main>
    </>
  );
}
