import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/guides/14-day-viral-video-research", destination: "/guides/7-day-viral-video-research", permanent: true }];
  },
};

export default nextConfig;
