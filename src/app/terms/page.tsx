import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL, LEGAL_UPDATED } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "Terms of Service";
const description = "The terms for using ViralOwl, its free tools, REST API and MCP server: accounts, credits, refunds, third-party content, AI output, liability and governing law.";
export const metadata = { title, description, alternates: { canonical: "/terms" }, openGraph: { title, description, url: "/terms", images: [ogImage(title)] } };

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "agreement", title: "Agreement",
    body: (<>
      <p>These Terms of Service (&quot;Terms&quot;) are an agreement between you and {LEGAL.operator}, who operates {LEGAL.entity} from {LEGAL.country} (&quot;{LEGAL.entity}&quot;, &quot;we&quot;, &quot;us&quot;). They cover the website at viralowl.app, the web app, the free tools, the REST API and the MCP server (together, the &quot;Service&quot;).</p>
      <p>By creating an account, using an API key or connecting an AI assistant, you accept these Terms and our <Link href="/privacy">Privacy Policy</Link>. If you use the Service for a company, you confirm that you are allowed to accept these Terms for it, and &quot;you&quot; includes that company.</p>
    </>),
  },
  {
    id: "accounts", title: "Accounts",
    body: (<ul>
      <li>You must be at least 18 years old and give a valid email address you control.</li>
      <li>One person per account. Do not share your login. Use a team workspace if several people need access.</li>
      <li>You are responsible for activity under your account, API keys and connected apps. Keep your password and keys secret and revoke any key you think is exposed.</li>
      <li>Do not create multiple accounts to get extra free credits. We limit new accounts per network and may merge or close duplicate accounts.</li>
    </ul>),
  },
  {
    id: "acceptable-use", title: "Acceptable use",
    body: (<>
      <p>You may use the Service to research advertising and short-form video, find creative inspiration and plan your own original content. You must not:</p>
      <ul>
        <li>break any law, platform rule or third-party right while using the Service or its output;</li>
        <li>re-upload, resell, redistribute or claim as your own the ads, videos or other creatives of third parties (see <a href="#third-party-content">Third-party content</a>);</li>
        <li>use the Service to harass, track or build profiles of private individuals;</li>
        <li>scrape, bulk-download or mirror the Service, or resell access to it or to its data, except through the API within your plan;</li>
        <li>probe, scan or test the Service for vulnerabilities except under our responsible disclosure process on the <Link href="/security">Security page</Link>;</li>
        <li>bypass credit limits, rate limits, authentication or other technical restrictions, or interfere with the Service for other users;</li>
        <li>use AI output to make misleading health, financial or other claims in your ads.</li>
      </ul>
    </>),
  },
  {
    id: "credits-plans-trials", title: "Credits, plans and trials",
    body: (<>
      <ul>
        <li><strong>Credits.</strong> Searches use search credits and AI features (teardowns and landing page analyses) use teardown credits. A search is free if every source is already cached. Reading your boards, teardowns, analyses and watchlist does not use credits. If a job fails on our side, the credit is refunded automatically.</li>
        <li><strong>Free trial.</strong> New accounts receive a small number of free credits, currently 3 searches and 2 AI teardowns. Trial credits have no cash value, cannot be transferred and may be changed or withdrawn for new accounts.</li>
        <li><strong>Paid plans.</strong> Paid plans and their monthly allowances are shown on the <Link href="/pricing">Pricing page</Link>. Paid plans are billed monthly in advance through our payment provider and merchant of record, Polar (listed on our <Link href="/subprocessors">Subprocessors page</Link>). You can upgrade, downgrade or cancel from the billing portal in Settings. Unused monthly credits do not roll over unless the plan says so.</li>
        <li><strong>Fair use.</strong> To protect the Service, a platform-wide daily budget for data and AI providers applies. When it is reached, new searches and AI jobs return an error until the next day (UTC).</li>
        <li><strong>Price changes.</strong> We will give at least 30 days&apos; notice of a price change for an existing paid subscription. The new price applies from your next billing period after the notice.</li>
        <li><strong>Taxes.</strong> Prices exclude taxes unless stated. You are responsible for applicable taxes.</li>
      </ul>
    </>),
  },
  {
    id: "cancellation-and-refunds", title: "Cancellation and refunds",
    body: (<>
      <ul>
        <li>You can cancel a paid plan at any time. Your plan stays active until the end of the current billing period and then does not renew.</li>
        <li>If you are not satisfied, you can request a full refund of your <strong>first payment</strong> for a paid plan within <strong>14 days</strong> of that payment by emailing {mail}.</li>
        <li>Renewal payments and later payments are not refunded, except where required by law or where we cannot provide the Service because of our own fault.</li>
        <li>We may refuse refunds where an account was used in breach of these Terms.</li>
      </ul>
      <p>The short version is on our <Link href="/refund-policy">Refund policy</Link> page. Nothing in these Terms limits rights you have under consumer protection laws that cannot be waived.</p>
    </>),
  },
  {
    id: "third-party-content", title: "Third-party content",
    body: (<>
      <p>The ads, videos, thumbnails, captions and pages shown in the Service are <strong>publicly available content owned by their advertisers and creators</strong>. They come from public sources such as the Meta Ad Library, TikTok Creative Center and public TikTok, Instagram, Facebook and YouTube posts. {LEGAL.entity} does not own this content and does not claim any rights in it.</p>
      <p>To make research possible, {LEGAL.entity} stores references (links and public metadata), thumbnails and cached copies of media for research, analysis and commentary. You may view, save, analyze and discuss this content in the Service. You must not re-upload, run, publish or sell other people&apos;s creatives as your own, or use their trademarks, likeness or footage without permission. Use what you learn to make your own original content.</p>
      <p>Metrics such as days running, variants, views or engagement are signals taken from public sources and may be incomplete or delayed. Other advertisers&apos; spend, revenue and ROAS are not available.</p>
      <p><strong>Removal requests.</strong> If you own content shown in the Service and want cached media removed, email {mail} with the link to the content and proof of ownership. We aim to act within 5 business days.</p>
    </>),
  },
  {
    id: "ai-output", title: "AI output",
    body: (<>
      <p>Teardowns, creative briefs, patterns, landing page analyses and other AI-generated output are produced automatically by third-party AI models from public content and your inputs. AI output can be wrong, incomplete or similar to output generated for other users. It is a starting point for your own judgment, not professional, legal or advertising-compliance advice.</p>
      <p>You are responsible for reviewing AI output before you use it, for the claims in your ads, and for complying with advertising platform policies and laws. As between you and us, you own the briefs and other output generated for you, subject to the rights of third parties in any underlying content.</p>
    </>),
  },
  {
    id: "api-and-mcp", title: "API and MCP use",
    body: (<>
      <p>You may use the REST API and MCP server with your own API keys or by connecting an AI assistant through OAuth. API and MCP requests use the same credits as the web app. Details, including credit costs, limits and error codes, are on the <Link href="/developers">Developers page</Link>.</p>
      <ul>
        <li>Keep keys out of public code and client-side apps. You can create up to 5 keys and revoke them at any time.</li>
        <li>Connected apps have limited permissions: they cannot delete boards or change sharing and public links.</li>
        <li>We may set or change rate limits, maximum result sizes or batch sizes to keep the Service reliable, and may suspend keys that cause abuse or excessive load.</li>
        <li>You are responsible for what your AI assistant does with your account through MCP.</li>
      </ul>
    </>),
  },
  {
    id: "intellectual-property", title: "Intellectual property",
    body: (<p>{LEGAL.entity}&apos;s software, design, text, logos and the compilation of the Service are owned by {LEGAL.operator} and protected by law. We grant you a limited, non-exclusive, non-transferable right to use the Service under these Terms. You keep ownership of the content you add, such as board names, tags and notes, and grant us a license to host and process it to provide the Service. If you send feedback, we may use it without obligation to you.</p>),
  },
  {
    id: "warranties", title: "Disclaimer of warranties",
    body: (<p>The Service is provided &quot;as is&quot; and &quot;as available&quot;. Data sources can change, return partial results or be temporarily unavailable. To the maximum extent permitted by law, we disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, accuracy and non-infringement. We do not promise that any ad, product or angle found through the Service will perform for you.</p>),
  },
  {
    id: "liability", title: "Limitation of liability",
    body: (<>
      <p>To the maximum extent permitted by law, {LEGAL.entity} and {LEGAL.operator} will not be liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, revenue, data or goodwill, arising from or related to the Service.</p>
      <p>Our total liability for all claims relating to the Service in any 12-month period is limited to the greater of (a) the amount you paid us for the Service in the 12 months before the event giving rise to the claim, and (b) USD 100. These limits do not apply to liability that cannot be limited by law, such as liability for fraud or for death or personal injury caused by negligence.</p>
    </>),
  },
  {
    id: "indemnity", title: "Indemnity",
    body: (<p>You will defend and indemnify {LEGAL.entity} against third-party claims arising from your breach of these Terms, your ads or content, or your use of third-party content obtained through the Service in a way these Terms do not allow.</p>),
  },
  {
    id: "termination", title: "Suspension and termination",
    body: (<>
      <p>You can stop using the Service at any time and ask us to delete your account at {mail}. We may suspend or close your account, or revoke API keys and connections, if you breach these Terms, create risk or legal exposure for us or others, or do not pay. Where reasonable, we will tell you first and give you a chance to fix the issue.</p>
      <p>If we discontinue the Service, we will give at least 30 days&apos; notice and refund any prepaid fees for the unused period. Sections that by their nature should survive termination, such as third-party content, intellectual property, disclaimers, liability and governing law, survive.</p>
    </>),
  },
  {
    id: "governing-law", title: "Governing law and disputes",
    body: (<p>These Terms are governed by the laws of {LEGAL.governingLaw}, without regard to conflict-of-laws rules. Before starting a formal dispute, please contact {mail} so we can try to resolve it informally within 30 days. Disputes that cannot be resolved informally will be handled by the competent courts of {LEGAL.governingLaw}. If you are a consumer, you also keep the protection of mandatory laws of your country of residence and may bring claims in your local courts where the law allows.</p>),
  },
  {
    id: "changes", title: "Changes to these Terms",
    body: (<p>We may update these Terms as the Service evolves. We will update the &quot;Last updated&quot; date and, for material changes, notify account holders by email or in the app at least 14 days before they take effect. If you continue to use the Service after that, the new Terms apply. If you do not agree, you can cancel and stop using the Service.</p>),
  },
  {
    id: "contact", title: "Contact",
    body: (<p>Questions about these Terms: {mail}, or see the <Link href="/contact">Contact page</Link>.</p>),
  },
];

export default function Terms() {
  return <LegalPage eyebrow="Legal" title={title} path="/terms" updated={LEGAL_UPDATED} intro={<p>Plain-English terms for using {LEGAL.entity}: use it to research and learn, make your own creatives, and keep your keys safe.</p>} sections={SECTIONS} />;
}
