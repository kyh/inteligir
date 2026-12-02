import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sitemap from "../app/sitemap.ts";
import { LEGAL_DOCS } from "./legal-docs.ts";
import { PAGES, statedDate } from "./page-meta.ts";
import { pageMetadata, pageTitle } from "./page-metadata.ts";
import { siteConfig } from "./site-config.ts";
import { homeMarkdown } from "./site-content.ts";
import { pageGraph } from "./structured-data.ts";

describe("page metadata", () => {
  it("gives every page a distinct title and description", () => {
    const pages = Object.values(PAGES);
    assert.strictEqual(new Set(pages.map(pageTitle)).size, pages.length);
    assert.strictEqual(new Set(pages.map((page) => page.description)).size, pages.length);
  });

  it("reads the effective date each legal doc states", () => {
    assert.match(statedDate(LEGAL_DOCS.privacy) ?? "", /^\d{4}-\d{2}-\d{2}$/u);
    assert.match(statedDate(LEGAL_DOCS.terms) ?? "", /^\d{4}-\d{2}-\d{2}$/u);
    assert.strictEqual(statedDate("Effective as of October 3, 2026."), "2026-10-03");
    assert.strictEqual(statedDate("no date here"), null);
  });

  it("names the page's own URL and image in its card, and its canonical address", () => {
    const image = { url: `${siteConfig.url}/og/about.jpg` };
    assert.partialDeepStrictEqual(pageMetadata(PAGES.about), {
      alternates: { canonical: `${siteConfig.url}/about` },
      openGraph: { images: [image], type: "website", url: `${siteConfig.url}/about` },
      title: { absolute: `About · ${siteConfig.name}` },
      twitter: { images: [image] },
    });
  });

  it("titles the home page as its own heading names it", () => {
    assert.strictEqual(homeMarkdown.split("\n", 1)[0], `# ${siteConfig.name}: ${PAGES.home.title}`);
  });

  it("gives the home page its own image, at the site's root", () => {
    const image = { url: `${siteConfig.url}/og.jpg` };
    assert.partialDeepStrictEqual(pageMetadata(PAGES.home), {
      alternates: { canonical: siteConfig.url },
      openGraph: { images: [image] },
      twitter: { images: [image] },
    });
  });

  it("dates a legal page as an article by the day its doc states", () => {
    assert.partialDeepStrictEqual(pageMetadata(PAGES.terms, { dateModified: "2026-10-03" }), {
      openGraph: { modifiedTime: "2026-10-03", type: "article" },
    });
  });

  it("gives a page below the root a two-step breadcrumb", () => {
    const [, breadcrumb] = pageGraph(PAGES.terms)["@graph"];
    assert.strictEqual(breadcrumb?.itemListElement?.length, 2);
  });
});

describe("the sitemap", () => {
  it("lists a lastModified only where a doc states one", () => {
    const entries = sitemap();
    const entryOf = (url: string) => entries.find((entry) => entry.url === url);
    assert.deepStrictEqual(entryOf(`${siteConfig.url}/`), { url: `${siteConfig.url}/` });
    assert.deepStrictEqual(entryOf(`${siteConfig.url}/terms`), {
      lastModified: statedDate(LEGAL_DOCS.terms),
      url: `${siteConfig.url}/terms`,
    });
  });
});
