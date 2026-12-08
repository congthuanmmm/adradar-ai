import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { ogImage } from "@/lib/seo";

const title = "ViralOwl Affiliate Program";
const description = "Earn recurring commission for every paying customer you refer to ViralOwl. Apply and get paid through Affitor.";
export const metadata = { title, description, alternates: { canonical: "/affiliates" }, openGraph: { title, description, url: "/affiliates", images: [ogImage(title, "Affiliates")] } };

const JOIN_URL = process.env.NEXT_PUBLIC_AFFITOR_JOIN_URL || "https://affitor.com/marketplace";

const SECTIONS: LegalSection[] = [
  { id: "how-it-works", title: "How it works", body: <ol className="list-decimal space-y-1 pl-5"><li>Apply to the ViralOwl program on Affitor and wait for approval.</li><li>Share your personal partner link from your Affitor dashboard.</li><li>When someone signs up through it and subscribes to a paid plan, you earn commission on their payments.</li></ol> },
  { id: "commission", title: "Commission and tracking", body: <p>You earn <strong>30%</strong> of what the customer pays, after discounts and before tax, on every payment for <strong>12 months</strong>, counted from the customer&apos;s first click on your link. Referrals are tracked with a cookie for <strong>60 days</strong>, and the most recent partner link counts. If these terms differ on our Affitor listing, the listing applies. See our <Link href="/privacy">Privacy Policy</Link>.</p> },
  { id: "payouts", title: "Payouts and reporting", body: <p>Affitor tracks clicks, sign-ups and commissions in your partner dashboard and pays you by Wise or bank transfer once commissions clear the program&apos;s hold period. Minimums, tax forms and withdrawal timing are set by Affitor.</p> },
  { id: "refunds", title: "Refunds", body: <p>If a customer is refunded, the matching commission is reversed or reduced. If it was already paid out, the amount is taken from your Affitor balance.</p> },
  { id: "rules", title: "Rules", body: <ul className="list-disc space-y-1 pl-5"><li>No commission on your own account or accounts you control, including email aliases.</li><li>No paid ads on ViralOwl or competitor brand terms, no spam, and no misleading claims about the product or results.</li><li>We may reject or remove partners and reverse commissions that look fraudulent.</li></ul> },
  { id: "apply", title: "Apply", body: <p><a href={JOIN_URL} rel="noopener noreferrer">Apply on Affitor</a>. Questions? <Link href="/contact">Contact us</Link> and choose the topic <strong>Partnership</strong>.</p> },
];

export default function Affiliates() {
  return <LegalPage eyebrow="Partners" title="Earn 30% recurring by recommending ViralOwl" intro={<p>Media buyers, agencies and creators: get paid every month your referrals stay subscribed.</p>} path="/affiliates" toc={false} sections={SECTIONS} />;
}
