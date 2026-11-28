import type { MetadataRoute } from "next";
import { FREE_TOOLS } from "@/lib/freeTools";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/pricing", "/free-tools", ...FREE_TOOLS.map((t) => `/free-tools/${t.slug}`), "/privacy", "/terms"];
  return paths.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : p.startsWith("/free-tools") ? 0.8 : 0.5 }));
}
