import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL, LEGAL_UPDATED } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Refund Policy";
const description = "Cancel a ViralOwl paid plan anytime and get a full refund of your first payment within 14 days. Failed jobs refund credits automatically.";
export const metadata = { title, description, alternates: { canonical: "/refund-policy" }, openGraph: { title, description, url: "/refund-policy", images: [ogImage(title)] } };

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

const SECTIONS: LegalSection[] = [
  { id: "cancel-anytime", title: "Cancel anytime", body: <p>You can cancel a paid plan at any time. Your plan stays active until the end of the current billing period and then does not renew. No cancellation fees.</p> },
  { id: "first-payment", title: "14-day refund on your first payment", body: <p>If {LEGAL.entity} is not right for you, email {mail} within 14 days of your first payment for a paid plan and we will refund that payment in full. Please send it from your account email so we can find your subscription.</p> },
  { id: "renewals", title: "Renewals", body: <p>Renewal payments and later payments are not refunded, except where required by law or where we could not provide the Service because of our own fault. Cancel before your renewal date to avoid the next charge.</p> },
  { id: "credits", title: "Credits and failed jobs", body: <p>If a search or AI job fails on our side, the credit is returned to your balance automatically. Free trial credits have no cash value.</p> },
  { id: "status", title: "Availability", body: <p>This policy applies to all paid plans bought on ViralOwl. Payments are processed by Polar, our merchant of record, and approved refunds go back to the original payment method. Full details are in the <Link href="/terms#cancellation-and-refunds">Cancellation and refunds</Link> section of our Terms of Service, which take precedence if anything here differs.</p> },
];

export default function RefundPolicy() {
  return <LegalPage eyebrow="Legal" title={title} path="/refund-policy" updated={LEGAL_UPDATED} toc={false} sections={SECTIONS} />;
}
