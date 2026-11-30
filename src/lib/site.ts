export const APP_NAME = "ViralOwl";
export const PROD_URL = "https://viralowl.app";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? PROD_URL;
/** Staging and preview deployments must stay out of search indexes. */
export const INDEXABLE = SITE_URL === PROD_URL;
export const TAGLINE =
  "Spot winning ads and 7-day breakout viral videos for any product. Reverse-engineer why they convert and turn them into ready-to-shoot creative briefs.";
export const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "ALL", name: "All countries" },
] as const;
export type Country = (typeof COUNTRIES)[number]["code"];
export const VIRAL_WINDOW_DAYS = 7;
/** Instagram keyword search mostly returns older Reels; when the viral window is too thin, Reels widen to this many days. */
export const REELS_FALLBACK_DAYS = 30;
export const MAX_SHORT_SECONDS = 180;

/** Legal identity used on policy, about, contact and security pages. */
export const LEGAL = { entity: "ViralOwl", operator: "Pham Cong Thuan", country: "Vietnam", email: "support@viralowl.app", governingLaw: "Vietnam" } as const;
export const LEGAL_UPDATED = "2026-12-01";
