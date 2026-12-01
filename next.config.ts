import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    return site && site !== "https://viralowl.app" ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : [];
  },
  async redirects() {
    return [
      { source: "/guides/14-day-viral-video-research", destination: "/guides/7-day-viral-video-research", permanent: true },
      {
        source: "/:path((?!api/|oauth|login|\\.well-known|_next/).*)",
        has: [{ type: "host", value: "adradar-ai.vercel.app" }],
        destination: "https://viralowl.app/:path",
        permanent: true,
      },
      {
        source: "/login",
        has: [{ type: "host", value: "adradar-ai.vercel.app" }],
        missing: [{ type: "query", key: "next", value: "/oauth.*" }],
        destination: "https://viralowl.app/login",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
