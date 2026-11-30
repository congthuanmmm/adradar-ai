import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL, LEGAL_UPDATED } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Data Processing Addendum";
const description = "ViralOwl's Data Processing Addendum (DPA) for business customers: GDPR Article 28 terms, security measures, subprocessors, international transfers and breach notice.";
export const metadata = { title, description, alternates: { canonical: "/dpa" }, openGraph: { title, description, url: "/dpa", images: [ogImage(title)] } };

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "scope", title: "Scope and roles",
    body: (<>
      <p>This Data Processing Addendum (&quot;DPA&quot;) forms part of the <Link href="/terms">Terms of Service</Link> between {LEGAL.entity}, operated by {LEGAL.operator} ({LEGAL.country}), and the business customer that accepts them (&quot;Customer&quot;). It applies when {LEGAL.entity} processes personal data on the Customer&apos;s behalf, for example the email addresses of team members the Customer invites, and the boards, notes and watchlists they create.</p>
      <p>For that data the Customer is the controller and {LEGAL.entity} is the processor. For account, billing, security and product-improvement data about the Customer&apos;s own users, {LEGAL.entity} acts as an independent controller as described in the <Link href="/privacy">Privacy Policy</Link>.</p>
      <p>Public ads and videos that the Service collects from ad libraries and social platforms are not Customer personal data and are outside this DPA.</p>
    </>),
  },
  {
    id: "details", title: "Details of processing",
    body: (<ul>
      <li><strong>Subject matter and duration:</strong> providing the Service for the term of the Customer&apos;s account.</li>
      <li><strong>Nature and purpose:</strong> hosting, storing, displaying and sharing Customer content inside the Service, and support.</li>
      <li><strong>Data subjects:</strong> the Customer&apos;s team members and other users it authorises.</li>
      <li><strong>Categories of data:</strong> names and email addresses, account identifiers, search keywords, saved items, notes, tags, briefs and watchlist entries.</li>
      <li><strong>Special categories:</strong> none are required. The Customer agrees not to submit them.</li>
    </ul>),
  },
  {
    id: "obligations", title: "Processor obligations",
    body: (<>
      <p>{LEGAL.entity} will:</p>
      <ul>
        <li>process Customer personal data only on the Customer&apos;s documented instructions, which are the Terms, this DPA and the Customer&apos;s use of the Service, unless the law requires otherwise, in which case it will tell the Customer first where the law allows;</li>
        <li>ensure that anyone authorised to process the data is bound by confidentiality;</li>
        <li>implement the security measures in section 5;</li>
        <li>help the Customer, taking into account the nature of the processing, to respond to data-subject requests and to meet its obligations on security, breach notification, impact assessments and prior consultation;</li>
        <li>make available the information needed to demonstrate compliance with this DPA and allow audits as described in section 8.</li>
      </ul>
    </>),
  },
  {
    id: "subprocessors", title: "Subprocessors",
    body: (<>
      <p>The Customer gives general authorisation for {LEGAL.entity} to use the subprocessors listed on the <Link href="/subprocessors">Subprocessors</Link> page. {LEGAL.entity} will update that page at least 14 days before a new subprocessor starts processing Customer personal data. The Customer may object on reasonable data-protection grounds by emailing {mail} during that period; if the parties cannot resolve the objection, the Customer may close its account and receive a pro-rata refund of prepaid fees for the unused period.</p>
      <p>{LEGAL.entity} imposes data-protection terms on each subprocessor that are no less protective than this DPA and remains responsible for their performance.</p>
    </>),
  },
  {
    id: "security", title: "Security measures",
    body: (<ul>
      <li>Encryption in transit (TLS) for all traffic and encryption at rest for the database and media storage.</li>
      <li>Row-level access controls so that a user can only read their own data and boards shared with their team.</li>
      <li>API keys and OAuth tokens stored only as hashes; keys can be revoked at any time.</li>
      <li>Least-privilege access to production systems, limited to the operator.</li>
    </ul>),
  },
  {
    id: "breach", title: "Personal data breaches",
    body: <p>{LEGAL.entity} will notify the Customer without undue delay, and in any case within 72 hours, after becoming aware of a personal data breach affecting Customer personal data. The notice will describe what happened, the data and people likely affected, the likely consequences and the measures taken or proposed. More details on the <Link href="/security">Security</Link> page.</p>,
  },
  {
    id: "transfers", title: "International transfers",
    body: <p>Customer personal data is stored in the United States and may be accessed from {LEGAL.country}. Where the GDPR or UK GDPR applies, transfers to countries without an adequacy decision are made under the European Commission&apos;s Standard Contractual Clauses (Module 2 or 3 as applicable) and the UK International Data Transfer Addendum, which are incorporated into this DPA by reference.</p>,
  },
  {
    id: "audits", title: "Audits",
    body: <p>On written request, no more than once a year, {LEGAL.entity} will answer a reasonable security questionnaire and provide relevant documentation. An on-site audit is available only where a supervisory authority requires it or after a breach, with 30 days&apos; notice and at the Customer&apos;s cost.</p>,
  },
  {
    id: "deletion", title: "Return and deletion",
    body: <p>The Customer can export boards as CSV at any time. When an account is closed, {LEGAL.entity} deletes Customer personal data within 30 days, unless the law requires it to be kept.</p>,
  },
  {
    id: "signing", title: "How to accept",
    body: <p>This DPA applies automatically to business customers who accept the Terms of Service. If your organisation needs a countersigned copy, email {mail} with your company name and address and we will send one for signature.</p>,
  },
];

export default function Dpa() {
  return <LegalPage eyebrow="Legal" title={title} path="/dpa" updated={LEGAL_UPDATED} sections={SECTIONS} intro={<p>For business customers that process personal data of their team members through {LEGAL.entity}.</p>} />;
}
