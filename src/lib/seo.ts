import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export const abs = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

export const ogImage = (title: string, kicker = "") =>
  `/og?${new URLSearchParams({ title, ...(kicker ? { kicker } : {}) }).toString()}`;

export function breadcrumbLd(items: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
  };
}

export const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#org`,
  name: APP_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/viralowl-512.png`,
};

export const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: APP_NAME,
  url: SITE_URL,
  description: TAGLINE,
  inLanguage: "en",
  publisher: { "@id": `${SITE_URL}/#org` },
};
