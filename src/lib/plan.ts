/** Plans that pay: anything other than the default trial. */
export const isPaidPlan = (plan?: string | null) => !!plan && plan !== "trial" && plan !== "free";

/** Searches older than this open only on paid plans. */
export const FREE_LIBRARY_DAYS = 7;

/** Rolling 24h audience-insight runs per account. */
export const INSIGHT_LIMIT = { free: 3, paid: 30 };

/** Platforms whose comments can be read, and which of them are free. */
export const INSIGHT_PLATFORMS = ["youtube", "tiktok", "reels"] as const;
export const FREE_INSIGHT_PLATFORMS = ["youtube"] as const;
