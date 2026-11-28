import Header from "@/components/Header";
import BrandAdsLookup from "@/components/free/BrandAdsLookup";
import { Faq, ToolHeader } from "@/components/free/shared";
import { FAQ } from "@/app/free-tools/faq";

const title = "Free Facebook Ads Lookup by Domain or Page";
const description = "See which Facebook and Instagram ads any brand is running right now, how long each has run, variant counts and Testing / Scaling labels. Free, no signup.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/free-tools/brand-ads-lookup" },
  openGraph: { title, description, url: "/free-tools/brand-ads-lookup" },
  twitter: { card: "summary", title, description },
};

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <ToolHeader emoji="🕵️" title="Brand Ads Lookup" subtitle="Enter a store domain, Facebook Page link or brand name. See their running Meta ads and which ones look like they are scaling." />
        <BrandAdsLookup />
        <Faq items={FAQ["brand-ads-lookup"]} />
      </main>
    </>
  );
}
