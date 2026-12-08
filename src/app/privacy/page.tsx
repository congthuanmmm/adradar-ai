import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL, LEGAL_UPDATED } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Privacy Policy";
const description = "What personal data ViralOwl collects, why, the legal bases, how long it is kept, who processes it and how to exercise your GDPR, UK GDPR and CCPA rights.";
export const metadata = { title, description, alternates: { canonical: "/privacy" }, openGraph: { title, description, url: "/privacy", images: [ogImage(title)] } };

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "who-we-are", title: "Who we are",
    body: (<>
      <p>{LEGAL.entity} (&quot;{LEGAL.entity}&quot;, &quot;we&quot;, &quot;us&quot;) is an ad and short-video research service available at viralowl.app, together with its REST API, MCP server and free tools (the &quot;Service&quot;). The Service is operated by {LEGAL.operator}, based in {LEGAL.country}, who is the data controller for the personal data described in this policy.</p>
      <p>This policy explains what personal data we collect, why we collect it, how long we keep it, who we share it with and what rights you have. It applies to visitors of our website, people who create an account, and people who use the Service through the API or an AI assistant connected over MCP. Questions about this policy can be sent to {mail}.</p>
    </>),
  },
  {
    id: "data-we-collect", title: "Data we collect",
    body: (<>
      <p>We collect only what the Service needs to work, to prevent abuse and to support you.</p>
      <h3>Data you give us</h3>
      <ul>
        <li><strong>Account data.</strong> Your email address and password when you sign up. Passwords are handled by our authentication provider and stored as salted hashes; we never see them in plain text.</li>
        <li><strong>Searches.</strong> The product or niche keywords you search, the country you select, and which data sources returned results.</li>
        <li><strong>Saved items and work product.</strong> Items you save to swipe boards, tags, AI teardowns, creative briefs, multi-video patterns, landing page analyses, watchlist entries (competitor domains, Facebook Pages or keywords) and their alerts.</li>
        <li><strong>Team data.</strong> If you create or join a team, the team name, the members&apos; email addresses and shared boards.</li>
        <li><strong>Support messages.</strong> Your name (optional), email, topic and message when you use the contact form or email us.</li>
      </ul>
      <h3>Data created when you use the Service</h3>
      <ul>
        <li><strong>API keys and OAuth tokens.</strong> When you create an API key or connect an AI assistant with OAuth, we store a SHA-256 hash of the key or token, a short non-secret prefix, the connected app name, and when it was created, last used or revoked. We cannot recover a key from its hash.</li>
        <li><strong>Usage logs.</strong> Credit balances and totals, timestamps of searches, teardowns and analyses, and the cost of the third-party calls they required. Our hosting provider also keeps standard request logs (IP address, user agent, URL, status code) for security and debugging.</li>
        <li><strong>Website usage events.</strong> For selected guides and tools, we record the page, broad referral category and step completed to understand how visitors use the Service.</li>
        <li><strong>Hashed IP address.</strong> To limit sign-ups, free-tool uses and contact messages per network, we store a salted one-way hash of your IP address, not the IP address itself.</li>
      </ul>
      <h3>Cookies and local storage</h3>
      <p>We do not use advertising cookies, cross-site tracking or third-party analytics cookies. To keep you signed in, our authentication library stores your session token in your browser&apos;s local storage. This is strictly necessary for the Service, so it does not require consent under the ePrivacy rules. You can clear it at any time by signing out or clearing site data in your browser.</p>
      <p>If you arrive through a partner referral link, our affiliate provider Affitor sets a first-party cookie named <code>affitor_click_id</code> in your browser. It identifies the partner who referred you so that partner can be credited with a commission if you create an account and subscribe. If you sign up or buy after that, we send Affitor your account ID, your email address and the order amount. It is not used for advertising or cross-site tracking, and you can delete it in your browser at any time.</p>
      <p>Session storage keeps the guide or tool you came from and preserves your hook analysis when you choose to turn it into a brief in the same tab.</p>
      <h3>Public third-party content</h3>
      <p>The Service shows ads and videos that are already publicly available, such as ads in the Meta Ad Library and TikTok Creative Center and public TikTok, Instagram, Facebook and YouTube videos. These records may include the public name, handle or page of the advertiser or creator. We process this information to provide research features. See the <Link href="/terms#third-party-content">Terms of Service</Link> for how creators can ask us to remove cached media.</p>
    </>),
  },
  {
    id: "purposes-and-legal-bases", title: "How we use data and our legal bases",
    body: (<>
      <p>If you are in the European Economic Area (EEA) or the United Kingdom, we must have a legal basis under the GDPR or UK GDPR for each use of personal data. We rely on these bases:</p>
      <ul>
        <li><strong>Performance of a contract (Art. 6(1)(b)).</strong> Creating and running your account, running searches and AI teardowns, saving boards, sharing with your team, issuing API keys and OAuth connections, tracking credits and sending you service messages such as password resets.</li>
        <li><strong>Legitimate interests (Art. 6(1)(f)).</strong> Keeping the Service secure, preventing abuse and fraud (for example the hashed-IP limits), caching search results so repeated searches are faster and cheaper, monitoring costs and reliability, and improving the product from aggregated usage. We balance these interests against your rights and keep the data minimal.</li>
        <li><strong>Legal obligation (Art. 6(1)(c)).</strong> Keeping records we are required to keep, for example tax and accounting records once paid plans are available, and responding to lawful requests.</li>
        <li><strong>Consent (Art. 6(1)(a)).</strong> Only where we ask for it, for example if you opt in to product emails in the future. You can withdraw consent at any time.</li>
      </ul>
      <p>We do not sell your personal data, we do not share it for cross-context behavioral advertising, and we do not use your searches, boards or teardowns to train AI models.</p>
    </>),
  },
  {
    id: "sharing", title: "Who we share data with",
    body: (<>
      <p>We share personal data only with service providers that help us run the Service (subprocessors), under contracts or terms that require them to protect it and use it only to provide their service. The full list, with purpose and location, is on our <Link href="/subprocessors">Subprocessors page</Link>. In short:</p>
      <ul>
        <li>Hosting and infrastructure: Vercel (hosting), Supabase (database and authentication), Cloudflare R2 (media storage).</li>
        <li>Payments: Polar, our merchant of record, receives your email, billing details and payment information when you buy a plan. We do not see or store full card numbers.</li>
        <li>Partner program: Affitor, our affiliate platform, receives the referral click, your account ID, email address and order amounts when you arrive through a partner link, so it can attribute and pay the partner commission.</li>
        <li>Email: Resend delivers account emails such as password resets and receives your email address.</li>
        <li>AI providers: Google (Vertex AI and the Gemini API), with OpenAI as a backup for text-only requests. They receive the public content and the prompts needed to produce a teardown, brief or analysis, not your password or API keys.</li>
        <li>Data providers: Apify, ScrapeCreators and the YouTube Data API receive search keywords, country and watchlist targets so they can return public ads and videos. They do not receive your email address.</li>
        <li>Landing page tools: Jina AI Reader and Microlink receive the landing page URL you ask us to analyze.</li>
      </ul>
      <p>If you join a team, your teammates can see the boards, teardowns and briefs you share with the team. If you create a public share link for a board, anyone with the link can see the items on that board. We may also disclose data if required by law, to protect our rights or users, or as part of a merger or sale of the Service, in which case this policy will continue to apply to your data.</p>
    </>),
  },
  {
    id: "retention", title: "How long we keep data",
    body: (<>
      <ul>
        <li><strong>Account, boards, teardowns, briefs, watchlist and team data:</strong> for as long as your account is active. When you ask us to delete your account, we delete it and the linked records within 30 days.</li>
        <li><strong>Search history:</strong> linked to your account while it is active. When the account is deleted, the link to you is removed and only the query text, country and date remain as anonymous aggregate data.</li>
        <li><strong>Search result cache:</strong> shared, non-personal caches of public results expire after 20 to 48 hours depending on the source.</li>
        <li><strong>API keys and OAuth tokens:</strong> hashes are kept until you revoke them or delete your account. OAuth access tokens expire after 7 days and refresh tokens after 90 days.</li>
        <li><strong>Hashed IP records:</strong> used for 24-hour abuse limits and kept for no longer than 12 months.</li>
        <li><strong>Support messages:</strong> up to 24 months after the conversation ends, so we can follow up on the same issue.</li>
        <li><strong>Hosting request logs:</strong> according to our hosting provider&apos;s standard retention, which is typically days to weeks.</li>
        <li><strong>Cached third-party media:</strong> kept while it is needed for research features and within our storage limits, and removed on a valid request from the content owner.</li>
      </ul>
    </>),
  },
  {
    id: "your-rights", title: "Your rights",
    body: (<>
      <h3>EEA and UK (GDPR and UK GDPR)</h3>
      <p>You have the right to access your personal data, correct it, delete it, restrict or object to its processing, receive it in a portable format, and withdraw consent where processing is based on consent. You also have the right to lodge a complaint with your local data protection authority (in the UK, the Information Commissioner&apos;s Office).</p>
      <h3>California (CCPA as amended by the CPRA)</h3>
      <p>California residents have the right to know what personal information we collect, use and disclose, to request deletion, to correct inaccurate information, and to opt out of the sale or sharing of personal information. We do not sell or share personal information as those terms are defined in the CCPA, and we do not use sensitive personal information to infer characteristics. We will not discriminate against you for exercising your rights. You may use an authorized agent to make a request on your behalf.</p>
      <h3>How to make a request</h3>
      <p>Email {mail} from the address on your account, or use the <Link href="/support#contact">contact form</Link> with the topic &quot;Data request&quot;. We may ask you to confirm the request from your account email to verify your identity. We respond within 30 days (45 days for California requests where allowed), and usually much sooner. You can also export a board as CSV and revoke API keys or connected apps yourself in the app settings.</p>
    </>),
  },
  {
    id: "international-transfers", title: "International transfers",
    body: (<>
      <p>{LEGAL.entity} is operated from {LEGAL.country}, and our main providers store and process data in the United States and the European Union. This means your data may be transferred outside your country, including outside the EEA and UK.</p>
      <p>Where we transfer personal data from the EEA or UK to a country without an adequacy decision, we rely on the safeguards offered by our providers, such as the European Commission&apos;s Standard Contractual Clauses and the UK International Data Transfer Addendum, or on the EU-U.S. Data Privacy Framework where the provider is certified. You can ask us for more information about these safeguards at {mail}.</p>
    </>),
  },
  {
    id: "security", title: "Security",
    body: (<p>We use HTTPS for all traffic, store API keys and OAuth tokens only as hashes, enable row-level security on our database tables, keep privileged service credentials on the server, and limit what connected apps can do. No system is perfectly secure, so we cannot guarantee absolute security. Read more on our <Link href="/security">Security page</Link>. If we become aware of a breach that affects your personal data, we will notify you and the relevant authorities as required by law.</p>),
  },
  {
    id: "children", title: "Children",
    body: (<p>The Service is a business tool and is not directed to children. You must be at least 18 years old to create an account. We do not knowingly collect personal data from anyone under 16. If you believe a child has given us personal data, contact {mail} and we will delete it.</p>),
  },
  {
    id: "changes", title: "Changes to this policy",
    body: (<p>We may update this policy when the Service or the law changes. We will change the &quot;Last updated&quot; date at the top and, for material changes, notify account holders by email or in the app before the change takes effect.</p>),
  },
  {
    id: "contact", title: "Contact",
    body: (<p>For privacy questions or requests, contact {LEGAL.operator}, operator of {LEGAL.entity}, at {mail}. You can also reach us through the <Link href="/contact">Contact page</Link>.</p>),
  },
];

export default function Privacy() {
  return <LegalPage eyebrow="Legal" title={title} path="/privacy" updated={LEGAL_UPDATED} intro={<p>We collect the minimum data needed to run {LEGAL.entity}, we never sell it, and you can ask us to delete it at any time.</p>} sections={SECTIONS} />;
}
