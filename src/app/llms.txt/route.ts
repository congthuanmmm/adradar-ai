import { FREE_TOOLS } from "@/lib/freeTools";
import { FAQ } from "@/lib/faq";
import { FEATURES, SOLUTIONS } from "@/lib/marketing";
import { legacyGuides } from "@/lib/resources";
import { GROUPS, entries, type Group } from "@/lib/content";
import { TREND_CATEGORIES } from "@/lib/trendCategories";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

export const dynamic = "force-static";

const link = (path: string, label: string, desc: string) => `- [${label}](${SITE_URL}${path}): ${desc}`;

export function GET() {
  const body = [
    `# ${APP_NAME}`,
    "",
    `> ${TAGLINE}`,
    "",
    `${APP_NAME} is a web app for ad and short-video research. It searches running Meta (Facebook/Instagram) ads, TikTok Creative Center top ads, organic TikTok, YouTube Shorts and Instagram Reels posted in the last 7 days, and, on paid plans, Facebook Reels from the last 90 days. AI teardowns break a video into hook, script, storyboard and why it converts, then turn it into a creative brief. Users save results to swipe boards, track competitors on a watchlist, and use a REST API or MCP server (OAuth) from ChatGPT, Claude, Codex or Cursor.`,
    "",
    "Data comes from public sources (Meta Ad Library, TikTok, YouTube Data API, Instagram, Facebook). Ad spend and sales numbers are not shown because the sources do not publish them.",
    "",
    "## Product",
    link("/", "Home", "What ViralOwl does, sources, how it works, FAQ"),
    ...FEATURES.map((f) => link(`/features/${f.slug}`, f.name, f.title)),
    link("/trends", "Viral video trends", "Weekly breakout videos by product category, refreshed every Sunday"),
    ...TREND_CATEGORIES.map((c) => link(`/trends/${c.slug}`, `Viral ${c.name} videos this week`, `Top ${c.name.toLowerCase()} short videos from the last 7 days`)),
    link("/pricing", "Pricing", "Free trial with 3 searches and 2 AI teardowns, paid plans"),
    "",
    "## Solutions",
    ...SOLUTIONS.map((s) => link(`/solutions/${s.slug}`, s.name, s.title)),
    "",
    "## Free tools",
    ...FREE_TOOLS.map((t) => link(`/free-tools/${t.slug}`, t.name, t.short)),
    "",
    "## Resources",
    link("/resources", "All resources", "Guides, answers, glossary and tool comparisons in one place"),
    "",
    "## Guides",
    ...entries("guides").map((e) => link(`/guides/${e.slug}`, e.title, e.description)),
    ...legacyGuides().map((g) => link(`/guides/${g.slug}`, g.title, g.desc)),
    "",
    ...(Object.keys(GROUPS) as Group[]).filter((g) => g !== "guides").flatMap((g) => { const list = entries(g); return list.length ? [`## ${GROUPS[g].label}`, ...list.map((e) => link(`/${g}/${e.slug}`, e.title, e.answer.split(". ")[0])), ""] : []; }),
    "## Developers",
    link("/developers", "API and MCP", `REST API, CSV export and MCP server at ${SITE_URL}/api/mcp with OAuth 2.1`),
    link("/api/v1/openapi.json", "OpenAPI spec", "OpenAPI 3.1 description of the REST API under /api/v1"),
    "",
    "## FAQ",
    ...FAQ.map(([q, a]) => `- **${q}** ${a}`),
    "",
    "## Optional",
    link("/support", "Support", "Contact form and help"),
    link("/privacy", "Privacy policy", "Data collected, legal bases, retention, GDPR/UK GDPR/CCPA rights and international transfers"),
    link("/terms", "Terms of service", "Accounts, credits, refunds, third-party content, AI output, API use and governing law"),
    link("/refund-policy", "Refund policy", "Cancel anytime; 14-day refund on the first payment for a paid plan"),
    link("/about", "About", `What ${APP_NAME} is, who operates it and where the data comes from`),
    link("/contact", "Contact", "Support email and form, 1 business day response target"),
    link("/security", "Security", "HTTPS, hashed API keys and OAuth tokens, row-level security, responsible disclosure"),
    link("/subprocessors", "Subprocessors", "Third-party services that process data, with purpose and location"),
    link("/dpa", "Data Processing Addendum", "GDPR Article 28 terms for business customers"),
    link("/status", "Status", "Live health of the site, database, search and weekly trend scans"),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
