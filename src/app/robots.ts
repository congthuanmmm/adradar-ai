import type { MetadataRoute } from "next";
import { INDEXABLE, SITE_URL } from "@/lib/site";

// Private pages send noindex, so crawlers must be allowed to fetch them to see it.
const PRIVATE = ["/api/", "/admin"];

// Search, AI answer engines and user-triggered agents may read every public page.
const AI_BOTS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot",
  "Claude-SearchBot", "Claude-User", "ClaudeBot",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot", "Applebot-Extended",
  "Bingbot", "DuckAssistBot", "meta-externalagent", "MistralAI-User", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  // Non-production stays crawlable so bots see the noindex header and drop any indexed URLs.
  if (!INDEXABLE) return { rules: [{ userAgent: "*", allow: "/" }] };
  return {
    rules: [
      { userAgent: "*", allow: ["/", "/api/v1/openapi.json"], disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt", "/api/v1/openapi.json"], disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
