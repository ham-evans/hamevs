import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray package-lock.json in ~/coding otherwise
  // makes Turbopack infer the parent directory as the root.
  turbopack: {
    root: path.join(__dirname),
  },
  // /running was renamed to /blog; keep old links (shared posts, Strava
  // descriptions, search results) working.
  async redirects() {
    return [
      { source: "/running", destination: "/blog", permanent: true },
      { source: "/running/:path*", destination: "/blog/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
