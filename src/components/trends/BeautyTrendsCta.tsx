"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useSession } from "@/lib/hooks/useSession";
import { rememberSeoLanding, trackSeo } from "@/lib/seoEvents";

export default function BeautyTrendsCta({ query, hasResults }: { query: string; hasResults: boolean }) {
  const { session } = useSession();
  const recorded = useRef(false);
  const destination = `/app?${new URLSearchParams({ q: query, source: "beauty-trends" })}`;

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    rememberSeoLanding("trends", "beauty-trends");
    trackSeo("trends", "entry", "beauty-trends");
    if (hasResults) trackSeo("trends", "result", "beauty-trends");
  }, [hasResults]);

  return (
    <Link
      href={session ? destination : `/login?mode=signup&next=${encodeURIComponent(destination)}`}
      onClick={() => trackSeo("trends", "cta", "beauty-trends")}
      className="btn-grad mt-4 inline-block rounded-full px-5 py-2.5 font-semibold"
    >
      Find more skincare videos
    </Link>
  );
}
