import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
