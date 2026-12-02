"use client";

import { useEffect, useRef } from "react";
import { isSeoSource, rememberSeoLanding, SEO_FLOWS, trackSeo, type SeoFlow } from "@/lib/seoEvents";

export default function SeoLanding({ flow, article }: { flow: SeoFlow; article?: string }) {
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    if (article) {
      rememberSeoLanding(flow, article);
      return;
    }

    const tool = SEO_FLOWS[flow].tool;
    const from = new URLSearchParams(location.search).get("from");
    if (!SEO_FLOWS[flow].articles.some((candidate) => candidate === from)) rememberSeoLanding(flow, tool);
    trackSeo(flow, "entry", isSeoSource(flow, from) ? from : tool);
  }, [flow, article]);
  return null;
}
