import type { Graph, ListItem, QuantitativeValue } from "schema-dts";

import type { PageMeta } from "#/lib/page-meta.ts";
import { absoluteUrl, pageTitle } from "#/lib/page-metadata.ts";
import { siteConfig } from "#/lib/site-config.ts";

const { contact, description, downloadUrl, github, name, twitterUrl, url } = siteConfig;

const ORGANIZATION_ID = `${url}/#organization`;
const WEBSITE_ID = `${url}/#website`;
const APP_ID = `${url}/#app`;

export const siteGraph = () =>
  ({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": ORGANIZATION_ID,
        "@type": "Organization",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: contact.email,
          url: `${url}/contact`,
        },
        founder: { "@type": "Person", name: "Kaiyu Hsu", sameAs: [twitterUrl] },
        logo: `${url}/favicon/web-app-manifest-512x512.png`,
        name,
        sameAs: [github, twitterUrl],
        url,
      },
      {
        "@id": WEBSITE_ID,
        "@type": "WebSite",
        description,
        name,
        publisher: { "@id": ORGANIZATION_ID },
        url,
      },
      {
        "@id": APP_ID,
        "@type": "SoftwareApplication",
        applicationCategory: "ProductivityApplication",
        description:
          "A personal workspace for notes, plans and the links, articles, images, PDFs and files you save, kept in your account and shown on your Mac, your iPhone and in a browser, with a built-in AI agent that files, tags and edits it with you.",
        downloadUrl,
        license: "https://opensource.org/licenses/MIT",
        name,
        operatingSystem: "macOS (Apple silicon)",
        publisher: { "@id": ORGANIZATION_ID },
        sameAs: [github],
        url,
      },
    ],
  }) satisfies Graph;

const pixels = (value: number) =>
  ({ "@type": "QuantitativeValue", unitCode: "E37", value }) satisfies QuantitativeValue;

const breadcrumbStep = (position: number, stepName: string, item: string) =>
  ({ "@type": "ListItem", item, name: stepName, position }) satisfies ListItem;

const PAGE_TYPE = {
  about: "AboutPage",
  contact: "ContactPage",
  home: "WebPage",
  legal: "WebPage",
} as const satisfies Record<PageMeta["kind"], string>;

/** The page's own node and its breadcrumb, beside the site-wide graph the root document carries. */
export const pageGraph = (page: PageMeta, options: { dateModified?: string | null } = {}) => {
  const pageUrl = absoluteUrl(page.path);
  const isHome = page.kind === "home";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${pageUrl}#webpage`,
        "@type": PAGE_TYPE[page.kind],
        about: isHome ? { "@id": APP_ID } : undefined,
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        dateModified: options.dateModified ?? undefined,
        description: page.description,
        inLanguage: "en-US",
        isPartOf: { "@id": WEBSITE_ID },
        name: pageTitle(page),
        primaryImageOfPage: {
          "@type": "ImageObject",
          caption: page.image.alt,
          height: pixels(page.image.height),
          url: absoluteUrl(page.image.path),
          width: pixels(page.image.width),
        },
        url: pageUrl,
      },
      {
        "@id": `${pageUrl}#breadcrumb`,
        "@type": "BreadcrumbList",
        itemListElement: [
          breadcrumbStep(1, name, url),
          ...(isHome ? [] : [breadcrumbStep(2, page.title, pageUrl)]),
        ],
      },
    ],
  } satisfies Graph;
};
