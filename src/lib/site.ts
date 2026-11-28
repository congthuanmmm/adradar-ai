export const APP_NAME = "AdRadar";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://adradar-ai.vercel.app";
export const TAGLINE =
  "Spot winning ads and 14-day breakout viral videos for any product. Reverse-engineer why they convert and turn them into ready-to-shoot creative briefs.";
export const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "ALL", name: "All countries" },
] as const;
export type Country = (typeof COUNTRIES)[number]["code"];
export const VIRAL_WINDOW_DAYS = 14;
export const MAX_SHORT_SECONDS = 180;
