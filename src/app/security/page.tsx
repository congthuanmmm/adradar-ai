import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Security at ViralOwl";
const description = "How ViralOwl protects your account and data: HTTPS, hashed API keys and OAuth tokens, row-level security, least-privilege access, data deletion and responsible disclosure.";
export const metadata = { title, description, alternates: { canonical: "/security" }, openGraph: { title, description, url: "/security", images: [ogImage(title)] } };

const mail = <a href={`mailto:${LEGAL.email}?subject=Security`}>{LEGAL.email}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "transport", title: "Encryption in transit",
    body: <p>All traffic to viralowl.app, the REST API and the MCP server is served over HTTPS (TLS). Our database, storage and AI providers are reached over encrypted connections.</p>,
  },
  {
    id: "credentials", title: "Passwords, API keys and OAuth tokens",
    body: (<ul>
      <li>Passwords are handled by Supabase Auth and stored as salted hashes. We never see or store them in plain text.</li>
      <li>API keys (<code>vo_…</code>) are shown once when created. We store only a SHA-256 hash and a short prefix, so a database leak would not reveal usable keys. You can create up to 5 keys and revoke any of them at any time.</li>
      <li>OAuth connections for ChatGPT, Claude and other MCP clients use the authorization code flow with PKCE (S256). Authorization codes expire after 5 minutes and can be used once. Access and refresh tokens are stored only as hashes and expire after 7 and 90 days.</li>
    </ul>),
  },
  {
    id: "access-control", title: "Access control",
    body: (<ul>
      <li>Row-level security is enabled on our Supabase database tables, so the public client key cannot read other users&apos; data.</li>
      <li>Privileged service keys live only in server-side environment variables and in server-only code. They are never sent to the browser.</li>
      <li>Each provider credential (data providers, AI, storage) is scoped to what it needs; for example the storage credential can only access object storage, not DNS or other account settings.</li>
      <li>API keys and connected apps have fewer rights than a signed-in user: they cannot delete boards or change sharing and public links.</li>
      <li>Cached media is stored in a private bucket and served through short-lived signed URLs.</li>
    </ul>),
  },
  {
    id: "abuse", title: "Abuse prevention",
    body: <p>Sign-ups, free tools and the contact form are limited per network using a salted one-way hash of the IP address. A platform-wide daily budget caps calls to data and AI providers. Admin features are restricted to an allowlist of accounts, and those accounts cannot be created through self sign-up.</p>,
  },
  {
    id: "data-deletion", title: "Data deletion",
    body: <p>You can ask us to delete your account and all linked data at any time by emailing <a href={`mailto:${LEGAL.email}?subject=Delete%20my%20account`}>{LEGAL.email}</a> from your account email. We complete deletion within 30 days. See the <Link href="/privacy#retention">Privacy Policy</Link> for retention details.</p>,
  },
  {
    id: "subprocessors", title: "Infrastructure and subprocessors",
    body: <p>{LEGAL.entity} runs on Vercel (hosting), Supabase (database and authentication) and Cloudflare R2 (media storage), and uses third-party AI and data providers. The full list with purpose and location is on the <Link href="/subprocessors">Subprocessors page</Link>. Live health is on the <Link href="/status">Status page</Link>.</p>,
  },
  {
    id: "certifications", title: "Certifications",
    body: <p>{LEGAL.entity} does not currently hold SOC 2, ISO 27001 or other security certifications. Our infrastructure providers publish their own compliance reports. If you need a security questionnaire answered, email {mail}.</p>,
  },
  {
    id: "disclosure", title: "Responsible disclosure",
    body: (<>
      <p>If you find a security issue, please email {mail} with the subject &quot;Security&quot;, steps to reproduce and the impact. We will acknowledge your report within 2 business days and keep you updated until it is fixed.</p>
      <ul>
        <li>Test only against your own account and data.</li>
        <li>Do not access, change or delete other users&apos; data, and stop if you reach it by accident.</li>
        <li>Do not run denial-of-service, spam or social engineering tests, and do not use automated scanners that create heavy load or spend credits at scale.</li>
        <li>Give us reasonable time to fix the issue before you disclose it publicly.</li>
      </ul>
      <p>We will not take legal action against good-faith research that follows these rules. We do not run a paid bug bounty at this time.</p>
    </>),
  },
];

export default function Security() {
  return <LegalPage eyebrow="Trust" title={title} path="/security" intro={<p>What we do to keep your account, searches and keys safe, and how to report a problem.</p>} sections={SECTIONS} />;
}
