export const TREND_CATEGORIES = [
  { slug: "beauty", name: "Beauty & skincare", query: "skincare" },
  { slug: "pets", name: "Pets", query: "dog products" },
  { slug: "home", name: "Home & kitchen", query: "kitchen gadgets" },
  { slug: "fashion", name: "Fashion", query: "womens fashion haul" },
  { slug: "baby", name: "Mom & baby", query: "baby products" },
  { slug: "gifts", name: "Christmas gifts", query: "christmas gift ideas" },
] as const;

export type TrendCategory = (typeof TREND_CATEGORIES)[number]["slug"];
export const TREND_PLATFORMS = [
  { id: "tiktok", label: "TikTok" },
  { id: "reels", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "youtube", label: "Shorts" },
] as const;
export const FREE_TREND_PREVIEW = 3;

export type TrendAds = { query: string; active: number; capped?: boolean; stores: number; longestDays: number; top: { pageName: string; daysRunning: number; libraryUrl: string }[] };
export type TrendVideo = {
  id: string;
  category: string;
  platform: string;
  kind: "selling" | "channel";
  views: number;
  product: string | null;
  url: string;
  title: string;
  thumbnail?: string;
  thumbKey?: string;
  creator: string;
  publishedAt: string;
  likes: number;
  comments: number;
  ads: TrendAds | null;
};
