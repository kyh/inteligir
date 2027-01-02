import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

// WARNING: frame-ancestors stays the only CSP directive: a strict script-src needs per-request nonces, which cacheComponents' prerendered shells cannot carry.
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
];

const config: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  experimental: {
    staleTimes: { dynamic: Infinity, static: Infinity },
  },
  headers: () => [
    { headers: SECURITY_HEADERS, source: "/:path*" },
    { headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }], source: "/:path+" },
  ],
  partialPrefetching: true,
  transpilePackages: [
    "@repo/contract",
    "@repo/db",
    "@repo/service",
    "@repo/ui",
    "@repo/vault-sync",
  ],
};

export default withWorkflow(config);
