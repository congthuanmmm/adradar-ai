export type Platform = "meta" | "tiktok" | "youtube" | "reels" | "facebook" | "tiktok_ads";
export type VideoPlatform = Exclude<Platform, "meta">;

export type AdData = {
  platform: "meta";
  externalId: string;
  pageName: string;
  pageId: string;
  pageAvatar?: string;
  pageLikes?: number;
  body: string;
  title?: string;
  cta?: string;
  linkUrl?: string;
  funnel: FunnelBadge;
  format: string;
  videoUrl?: string;
  thumbnail?: string;
  startDate: string;
  endDate?: string;
  daysRunning: number;
  variantCount: number;
  isActive: boolean;
  publisherPlatforms: string[];
  libraryUrl: string;
  reachEstimate?: number | null;
};

export type VideoData = {
  platform: VideoPlatform;
  externalId: string;
  url: string;
  title: string;
  thumbnail?: string;
  videoUrl?: string;
  views: number;
  likes: number;
  comments: number;
  shares: number | null;
  publishedAt: string;
  creator: string;
  duration: number;
  sponsored: boolean;
  language?: string;
  ctr?: number;
  ctrLabel?: string;
  budget?: string;
  objective?: string;
  /** TikTok Creative Center industry for top ads shown by category rather than keyword. */
  industry?: string;
};

export type FunnelBadge = "Direct Product Page" | "Pre-sell Advertorial" | "Quiz Funnel" | "Bundle Offer" | "Other";

export type Item<T = AdData | VideoData> = {
  id: string;
  kind: "ad" | "video";
  platform: Platform;
  data: T;
  relevance?: number;
};

export type SourceResult = {
  platform: Platform;
  items: Item[];
  cached: boolean;
  costUsd: number;
  provider: string;
  error?: string;
};

export type FlatData = Partial<Omit<AdData, "platform">> & Partial<Omit<VideoData, "platform">> & { platform: Platform };
