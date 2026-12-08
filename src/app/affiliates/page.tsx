import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "ViralOwl Affiliate Program";
const description = "Earn 30% recurring commission for 12 months on every paying customer you refer to ViralOwl. 60-day cookie, PayPal payouts.";
export const metadata = { title, description, alternates: { canonical: "/affiliates" }, openGraph: { title, description, url: "/affiliates", images: [ogImage(title, "Affiliates")] } };

const SECTIONS: LegalSection[] = [
  { id: "how-it-works", title: "How it works", body: <ol className="list-decimal space-y-1 pl-5"><li>Apply below. We approve by email and send your personal link.</li><li>Share your link, for example <code>viralowl.app/?ref=yourcode</code>.</li><li>When someone signs up through it and subscribes to a paid plan, you earn a commission on each of their payments.</li></ol> },
  { id: "commission", title: "Commission", body: <p>You earn <strong>30%</strong> of what the customer pays, after discounts and before tax, on every payment for <strong>12 months</strong> from their first paid order. Yearly plans pay 30% once, at purchase.</p> },
  { id: "tracking", title: "Tracking", body: <p>Your link sets a first-party cookie for <strong>60 days</strong>. If a visitor uses several links, the most recent one counts. The customer must create their ViralOwl account in that browser. See our <Link href="/privacy">Privacy Policy</Link>.</p> },
  { id: "payouts", title: "Payouts", body: <p>Commissions are paid by <strong>PayPal</strong> once your approved balance reaches <strong>$50</strong>. Payouts are made manually, so allow a few business days after you reach the minimum.</p> },
  { id: "refunds", title: "Refunds", body: <p>If a customer is refunded, the matching commission is reduced or reversed. If it was already paid, the difference is deducted from your next payout.</p> },
  { id: "rules", title: "Rules", body: <ul className="list-disc space-y-1 pl-5"><li>No commission on your own account or accounts you control, including email aliases.</li><li>No paid ads on ViralOwl or competitor brand terms, no spam, and no misleading claims about the product or results.</li><li>We may pause an affiliate or withhold commissions that look fraudulent, and may change these terms with notice by email.</li></ul> },
  { id: "dashboard", title: "Track your results", body: <p>Approved affiliates see clicks, sign-ups, paying customers and commissions in the <Link href="/app/affiliate">affiliate dashboard</Link>.</p> },
  { id: "apply", title: "Apply", body: <p>Create a free ViralOwl account first, then <Link href="/contact">contact us</Link>, choose the topic <strong>Partnership</strong> and tell us who you reach, your account email, the code you want, and your PayPal email. You can also write to <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.</p> },
];

export default function Affiliates() {
  return <LegalPage eyebrow="Partners" title="Earn 30% recurring by recommending ViralOwl" intro={<p>Media buyers, agencies and creators: get paid every month your referrals stay subscribed.</p>} path="/affiliates" toc={false} sections={SECTIONS} />;
}
