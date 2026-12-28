import { PRODUCTION_CLOUD_ORIGIN } from "@repo/contract/origin";
import type { Implementation } from "@modelcontextprotocol/server";

const favicon = (file: string) => `${PRODUCTION_CLOUD_ORIGIN}/favicon/${file}`;

/** How a connector introduces itself. */
export const SERVER_INFO = {
  icons: [
    { mimeType: "image/svg+xml", sizes: ["any"], src: favicon("favicon.svg") },
    { mimeType: "image/png", sizes: ["96x96"], src: favicon("favicon-96x96.png") },
    { mimeType: "image/png", sizes: ["180x180"], src: favicon("apple-touch-icon.png") },
  ],
  name: "inteligir",
  title: "Inteligir",
  version: "1.0.0",
  websiteUrl: PRODUCTION_CLOUD_ORIGIN,
} satisfies Implementation;
