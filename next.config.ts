import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow Mobile Hot Reloading WebSockets on local network
  experimental: {
    allowedRevalidateHeaderKeys: [] // placeholder to force type pass if needed, wait, next.js log said top level.
  },
  // The terminal error explicitly suggests top-level:
  allowedDevOrigins: ['192.168.29.143'],
};

export default nextConfig;
