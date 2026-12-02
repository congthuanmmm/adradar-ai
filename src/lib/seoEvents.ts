export const SEO_FLOWS = {
  watchlist: {
    tool: "brand-ads-lookup",
    articles: ["how-to-see-competitors-facebook-ads", "how-to-tell-how-long-a-facebook-ad-has-been-running"],
  },
  brief: { tool: "hook-analyzer", articles: ["ugc-ad-brief-for-creators"] },
  trends: { tool: "beauty-trends", articles: [] },
} as const;

export type SeoFlow = keyof typeof SEO_FLOWS;
export const SEO_STAGES = ["entry", "result", "cta", "completed"] as const;
export const SEO_CHANNELS = ["search", "ai", "other"] as const;

export function isSeoSource(flow: SeoFlow, source: unknown): source is string {
  return typeof source === "string" &&
    (source === SEO_FLOWS[flow].tool || SEO_FLOWS[flow].articles.some((article) => article === source));
}

function channel() {
  if (new URLSearchParams(location.search).get("utm_source") === "chatgpt.com") return "ai";
  if (!document.referrer) return "other";
  const host = new URL(document.referrer).hostname;
  if (/(^|\.)(chatgpt\.com|perplexity\.ai|copilot\.microsoft\.com)$/.test(host)) return "ai";
  if (/^(www\.)?google\.(com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})$/.test(host) ||
      /(^|\.)(bing\.com|search\.yahoo\.com|duckduckgo\.com)$/.test(host)) return "search";
  return "other";
}

export function rememberSeoLanding(flow: SeoFlow, source: string) {
  if (!isSeoSource(flow, source)) return;
  try {
    sessionStorage.setItem(`seo:${flow}`, JSON.stringify({ source, channel: channel() }));
  } catch {
    // Storage can be unavailable in private browsers.
  }
}

export function trackSeo(flow: SeoFlow, stage: (typeof SEO_STAGES)[number], source: string, firstSave = false) {
  let acquisition = channel();
  try {
    const saved = JSON.parse(sessionStorage.getItem(`seo:${flow}`) ?? "null");
    if (isSeoSource(flow, saved?.source) && SEO_CHANNELS.some((value) => value === saved?.channel)) {
      source = saved.source;
      acquisition = saved.channel;
    }
  } catch {
    // Send the event with the current page context when storage is unavailable.
  }
  if (!isSeoSource(flow, source)) return;
  void fetch("/api/seo-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ flow, stage, source, channel: acquisition, firstSave }),
    keepalive: true,
  }).catch(() => {});
}
