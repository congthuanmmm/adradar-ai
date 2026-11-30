import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/marketing/LegalPage";
import { LEGAL, VIRAL_WINDOW_DAYS } from "@/lib/site";
import { ogImage } from "@/lib/seo";

const title = "About ViralOwl";
const description = "What ViralOwl is, why it exists, who operates it and where its ad and viral video data comes from.";
export const metadata = { title, description, alternates: { canonical: "/about" }, openGraph: { title, description, url: "/about", images: [ogImage(title)] } };

const SECTIONS: LegalSection[] = [
  {
    id: "what", title: "What ViralOwl is",
    body: (<>
      <p>{LEGAL.entity} is a research tool for people who make ads and short-form video: e-commerce brands, dropshippers, media buyers, agencies and creative teams. Type a product or niche and it shows running Meta (Facebook and Instagram) ads, TikTok Creative Center top ads, and organic TikTok, YouTube Shorts, Instagram Reels and Facebook Reels posted in the last {VIRAL_WINDOW_DAYS} days.</p>
      <p>AI teardowns break a video into its hook, script, storyboard and angle, and turn it into a creative brief your editors or UGC creators can shoot. You can save results to swipe boards, share them with a team, track competitors on a watchlist, and use the same features from the <Link href="/developers">REST API and MCP server</Link> in ChatGPT, Claude, Codex or Cursor.</p>
    </>),
  },
  {
    id: "why", title: "Why it exists",
    body: (<p>Creative research usually means hours of scrolling the Meta Ad Library and TikTok, screenshots in random folders, and briefs written from memory. {LEGAL.entity} puts paid ads and organic breakouts in one search, shows the signals that are actually public (days running, variants, views, recency), and does the first pass of analysis so you spend your time deciding what to test, not collecting examples.</p>),
  },
  {
    id: "who", title: "Who operates it",
    body: (<>
      <p>{LEGAL.entity} is operated by {LEGAL.operator}, based in {LEGAL.country}. The same person is responsible for the product, support, privacy and security requests.</p>
      <p>Contact: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> or the <Link href="/contact">Contact page</Link>.</p>
    </>),
  },
  {
    id: "data", title: "How the data works",
    body: (<>
      <ul>
        <li><strong>Paid Meta ads</strong> come from the public Meta Ad Library, which lists active ads on Facebook, Instagram, Messenger and Audience Network.</li>
        <li><strong>TikTok ads</strong> come from TikTok Creative Center Top Ads, TikTok&apos;s public showcase of high-performing ads.</li>
        <li><strong>Organic videos</strong> come from public TikTok, YouTube (through the YouTube Data API), Instagram Reels and Facebook Reels posts.</li>
        <li>Public data is collected through data providers listed on our <Link href="/subprocessors">Subprocessors page</Link>. Results are cached for 20 to 48 hours so repeated searches are fast.</li>
        <li><strong>AI analysis</strong> uses Google Gemini, with OpenAI as a backup for some text-only steps.</li>
      </ul>
      <p>Public sources do not publish other advertisers&apos; spend, sales or ROAS, so {LEGAL.entity} does not show them. Days running, variants and views are signals, not guarantees. All ads and videos belong to their creators; see our <Link href="/terms#third-party-content">Terms</Link> for how we handle third-party content.</p>
    </>),
  },
  {
    id: "trust", title: "Trust and policies",
    body: (<ul>
      <li><Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms of Service</Link></li>
      <li><Link href="/security">Security</Link> and <Link href="/subprocessors">Subprocessors</Link></li>
      <li><Link href="/refund-policy">Refund policy</Link> and live <Link href="/status">Status</Link></li>
    </ul>),
  },
];

export default function About() {
  return <LegalPage eyebrow="Company" title={title} path="/about" toc={false} intro={<p>Find the ads and short videos that are working right now, understand why, and turn them into briefs your team can shoot.</p>} sections={SECTIONS} />;
}
