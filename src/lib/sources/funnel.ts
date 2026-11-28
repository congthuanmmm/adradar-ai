import type { FunnelBadge } from "@/lib/types";

export function classifyFunnel(url?: string, text = ""): FunnelBadge {
  if (!url) return "Other";
  const u = url.toLowerCase();
  const t = text.toLowerCase();
  if (/quiz|survey|questionnaire/.test(u)) return "Quiz Funnel";
  if (/bundle|buy-?\d|bogo|kit/.test(u) || /buy \d+ get|bundle/.test(t)) return "Bundle Offer";
  if (/\/(pages|blogs|articles?|story|review|advertorial|lp|pre-?sell)\//.test(u) || /advertorial/.test(u))
    return "Pre-sell Advertorial";
  if (/\/products?\//.test(u) || /\/dp\//.test(u) || /\/p\//.test(u)) return "Direct Product Page";
  return "Other";
}
