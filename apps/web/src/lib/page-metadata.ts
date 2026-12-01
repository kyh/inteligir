import type { Metadata } from "next";

import type { PageMeta } from "#/lib/page-meta.ts";
import { siteConfig } from "#/lib/site-config.ts";

export const absoluteUrl = (path: string) => `${siteConfig.url}${path === "/" ? "" : path}`;

export const pageTitle = (page: PageMeta) =>
  page.kind === "home" ? `${siteConfig.name}: ${page.title}` : `${page.title} · ${siteConfig.name}`;

/**
 * A page's title, description, canonical address and its own card. A page's `openGraph` and
 * `twitter` replace a layout's whole objects, so no layout sets them and each page's are complete.
 */
export const pageMetadata = (
  page: PageMeta,
  { dateModified }: { dateModified?: string | null } = {},
) => {
  const title = pageTitle(page);
  const url = absoluteUrl(page.path);

  const image = {
    alt: page.image.alt,
    height: page.image.height,
    url: absoluteUrl(page.image.path),
    width: page.image.width,
  };

  const card = {
    description: page.description,
    images: [image],
    locale: "en_US",
    siteName: siteConfig.name,
    title,
    url,
  };

  return {
    alternates: { canonical: url },
    description: page.description,
    openGraph:
      page.kind === "legal"
        ? { ...card, modifiedTime: dateModified ?? undefined, type: "article" }
        : { ...card, type: "website" },
    title: { absolute: title },
    twitter: {
      card: "summary_large_image",
      creator: siteConfig.twitter,
      description: page.description,
      images: [image],
      title,
    },
  } satisfies Metadata;
};
