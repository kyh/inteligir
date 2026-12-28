import type { NextConfig } from "next";
import { withEve } from "eve/next";
import { createRequire } from "node:module";
import path from "node:path";

import { VAULT_PAGE_PATH, WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";

import { SITE_POLICY } from "./src/lib/document-policy.ts";

const SITE_HEADERS = [
  { key: "Content-Security-Policy", value: SITE_POLICY },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
];

const PRIVATE_DOCUMENT_HEADERS = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const require = createRequire(import.meta.url);

const NAMED_REFERENCES_TABLE = `./${path.relative(
  import.meta.dirname,
  require.resolve("decode-named-character-reference"),
)}`;

export const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  headers: async () =>
    await Promise.resolve([
      { headers: SITE_HEADERS, source: "/((?!v1/blobs/|p/[^/]+/blobs/).*)" },
      { headers: PRIVATE_DOCUMENT_HEADERS, source: `${WORKSPACE_PAGE_PATH}/:path*` },
      { headers: PRIVATE_DOCUMENT_HEADERS, source: `${VAULT_PAGE_PATH}/:path*` },
      { headers: PRIVATE_DOCUMENT_HEADERS, source: "/app/:path*" },
      { headers: PRIVATE_DOCUMENT_HEADERS, source: "/connect/:path*" },
      // A published link is a secret: it never leaves in a Referer or lands in a search index.
      { headers: PRIVATE_DOCUMENT_HEADERS, source: "/p/:path*" },
    ]),
  partialPrefetching: true,
  reactCompiler: true,
  redirects: async () =>
    await Promise.resolve([
      { destination: WORKSPACE_PAGE_PATH, permanent: false, source: "/app" },
      // Mac app builds from before the rename still open /library.
      { destination: "/workspace/:path*", permanent: false, source: "/library/:path*" },
    ]),
  turbopack: {
    resolveAlias: { "decode-named-character-reference": { browser: NAMED_REFERENCES_TABLE } },
    rules: { "*": { condition: { query: "?raw" }, type: "text" } },
  },
};

export default withEve(nextConfig);
