import type { Implementation } from "@modelcontextprotocol/server";

import { APP_URL } from "../auth/app-url.ts";

const favicon = (file: string) => `${APP_URL}/favicon/${file}`;

/** How the connector introduces itself. */
export const SERVER_INFO = {
  icons: [
    { mimeType: "image/svg+xml", sizes: ["any"], src: favicon("favicon.svg") },
    { mimeType: "image/png", sizes: ["96x96"], src: favicon("favicon-96x96.png") },
    { mimeType: "image/png", sizes: ["180x180"], src: favicon("apple-touch-icon.png") },
  ],
  name: "inteligir",
  title: "Obsidian vault",
  version: "1.0.0",
  websiteUrl: APP_URL,
} satisfies Implementation;
