import type { MetadataRoute } from "next";
import { FREE_TOOLS } from "@/lib/freeTools";
import { FEATURES, SOLUTIONS } from "@/lib/marketing";
import { legacyGuides } from "@/lib/resources";
import { SITE_URL } from "@/lib/site";
import { TREND_CATEGORIES } from "@/lib/trendCategories";
import { GROUPS, allEntries, entries, type Group } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/trends", ...TREND_CATEGORIES.map((c) => `/trends/${c.slug}`), "/pricing", "/affiliates", "/free-tools", ...FREE_TOOLS.map((t) => `/free-tools/${t.slug}`), ...FEATURES.map((f) => `/features/${f.slug}`), ...SOLUTIONS.map((s) => `/solutions/${s.slug}`), "/resources", "/guides", ...legacyGuides().map((g) => `/guides/${g.slug}`), "/support", "/developers", "/privacy", "/terms", "/about", "/contact", "/security", "/status", "/subprocessors", "/dpa", "/refund-policy", ...(Object.keys(GROUPS) as Group[]).filter((g) => g !== "guides" && entries(g).length).map((g) => `/${g}`)];
  const content = allEntries().map((e) => ({ url: `${SITE_URL}/${e.group}/${e.slug}`, lastModified: e.updated, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...paths.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : p.startsWith("/free-tools") ? 0.8 : 0.5 })), ...content];
}
