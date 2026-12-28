import type { NextConfig } from "next";

import { SITE_POLICY } from "./src/lib/document-policy.ts";

const HEADERS = [
  { key: "Content-Security-Policy", value: SITE_POLICY },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

export const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  headers: async () => await Promise.resolve([{ headers: HEADERS, source: "/:path*" }]),
  reactCompiler: true,
};

export default nextConfig;
