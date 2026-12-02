import { createElement } from "react";
import { renderToString } from "react-dom/server";
import Markdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LEGAL_DOCS } from "./legal-docs.ts";

const { privacy, terms } = LEGAL_DOCS;

const render = (markdown: string) =>
  renderToString(
    createElement(Markdown, { rehypePlugins: [rehypeSlug], remarkPlugins: [remarkGfm] }, markdown),
  );

const ANCHOR_LINK = /\]\(#(?<anchor>[^)\s]+)\)/gu;
const ELEMENT_ID = /\bid="(?<id>[^"]+)"/gu;

const anchorsIn = (markdown: string) =>
  [...markdown.matchAll(ANCHOR_LINK)].flatMap((match) => match.groups?.anchor ?? []);

const idsIn = (html: string) =>
  [...html.matchAll(ELEMENT_ID)].flatMap((match) => match.groups?.id ?? []);

describe("heading ids", () => {
  for (const [heading, slug] of [
    ["Tracking & Other Technologies", "tracking--other-technologies"],
    ["How we use your personal information", "how-we-use-your-personal-information"],
    ["Changes to this Privacy Policy", "changes-to-this-privacy-policy"],
    ["5. Third-Party Services & Other Users", "5-third-party-services--other-users"],
    ["11. Dispute Resolution", "11-dispute-resolution"],
  ] as const) {
    it(`anchors ${heading} as GitHub does`, () => {
      assert.deepStrictEqual(idsIn(render(`## ${heading}\n`)), [slug]);
    });
  }

  it("numbers a repeated heading as GitHub does, afresh for each document", () => {
    const markdown = "# Notes\n\n## Retention\n\nOne.\n\n### Retention\n\nTwo.\n\n## Retention\n";
    assert.deepStrictEqual(idsIn(render(markdown)), [
      "notes",
      "retention",
      "retention-1",
      "retention-2",
    ]);
    assert.deepStrictEqual(idsIn(render(markdown)), [
      "notes",
      "retention",
      "retention-1",
      "retention-2",
    ]);
  });

  it("reads a heading's text through its inline markup", () => {
    assert.deepStrictEqual(idsIn(render("## The **bold** `code` part\n")), ["the-bold-code-part"]);
  });
});

describe("the legal docs", () => {
  for (const [_doc, markdown] of [
    ["docs/privacy.md", privacy],
    ["docs/terms.md", terms],
  ] as const) {
    it(`${_doc} renders every heading with a distinct id`, () => {
      const ids = idsIn(render(markdown));
      assert.ok(ids.length > 0);
      assert.strictEqual(new Set(ids).size, ids.length);
    });
  }

  it("lands every link in the privacy policy's index on one of its headings", () => {
    const anchors = anchorsIn(privacy);
    assert.ok(
      anchors.includes("every-address-the-app-talks-to"),
      "docs/privacy.md has no in-page links: the index is gone",
    );
    const ids = new Set(idsIn(render(privacy)));
    assert.deepStrictEqual(
      anchors.filter((anchor) => !ids.has(anchor)),
      [],
    );
  });

  it("links the terms to the privacy policy", () => {
    assert.ok(terms.includes("https://www.inteligir.com/privacy"));
  });
});
