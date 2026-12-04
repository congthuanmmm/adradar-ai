import { ogImage } from "@/lib/seo";
import Header from "@/components/Header";
import PricingPlans from "@/components/PricingPlans";
import { yearlyAvailable } from "@/lib/billing";

const title = "Pricing";
const description = "Start free with 3 searches and 2 AI teardowns. Paid plans for media buyers, dropshippers and agencies that research ads every week.";
export const metadata = { title, description, alternates: { canonical: "/pricing" }, openGraph: { title: `${title} · ViralOwl`, description, url: "/pricing", images: [ogImage("Simple plans that grow with your testing", "Pricing")] } };

export default async function Pricing({ searchParams }: { searchParams: Promise<{ interval?: string }> }) {
  const { interval } = await searchParams;
  const showYearly = yearlyAvailable();
  return (
    <>
      <Header />
      <PricingPlans showYearly={showYearly} initialInterval={showYearly && interval === "year" ? "year" : "month"} />
    </>
  );
}
