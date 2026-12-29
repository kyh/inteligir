import type { MetadataRoute } from "next";

import { DASHBOARD_PATH, SHARE_PATH } from "@repo/contract/paths";

import { siteConfig } from "#/lib/site-config.ts";

const iconOf = (size: number) =>
  ({
    purpose: "maskable",
    sizes: `${String(size)}x${String(size)}`,
    src: `/favicon/web-app-manifest-${String(size)}x${String(size)}.png`,
    type: "image/png",
  }) as const;

/** Makes the site installable, which is what puts it in Android's share menu. */
const manifest = () =>
  ({
    background_color: "#000000",
    display: "standalone",
    icons: [iconOf(192), iconOf(512)],
    id: DASHBOARD_PATH,
    name: siteConfig.name,
    share_target: {
      action: SHARE_PATH,
      method: "get",
      params: { text: "text", title: "title", url: "url" },
    },
    short_name: siteConfig.name,
    start_url: DASHBOARD_PATH,
    theme_color: "#000000",
  }) satisfies MetadataRoute.Manifest;

export default manifest;
