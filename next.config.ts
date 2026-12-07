import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    // Product photos are hotlinked stock images. Optimising them through the
    // Next server would fight the demo's "runs anywhere" goal, so the browser
    // fetches the originals directly.
    unoptimized: true,
  },
};

export default config;
