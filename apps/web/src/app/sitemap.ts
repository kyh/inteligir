import type { MetadataRoute } from "next";

import { LEGAL_DOCS } from "#/lib/legal-docs.ts";
import { PAGES, statedDate } from "#/lib/page-meta.ts";
import { siteConfig } from "#/lib/site-config.ts";
import { SITEMAP_PATHS } from "#/lib/site-content.ts";

const STATED: ReadonlyMap<string, string | null> = new Map([
  [PAGES.privacy.path, statedDate(LEGAL_DOCS.privacy)],
  [PAGES.terms.path, statedDate(LEGAL_DOCS.terms)],
]);

const sitemap = () =>
  SITEMAP_PATHS.map((path) => {
    const url = `${siteConfig.url}${path}`;
    const lastModified = STATED.get(path) ?? undefined;

    return lastModified === undefined ? { url } : { lastModified, url };
  }) satisfies MetadataRoute.Sitemap;

export default sitemap;
