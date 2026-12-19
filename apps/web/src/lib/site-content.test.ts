import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PAGES } from "./page-meta.ts";
import {
  aboutMarkdown,
  contactMarkdown,
  homeMarkdown,
  llmsTxt,
  notFoundMarkdown,
  SITEMAP_PATHS,
} from "./site-content.ts";
import { siteConfig } from "./site-config.ts";
import { siteGraph } from "./structured-data.ts";

const MIN_CHARS = 500;

const PREVIEW = "https://inteligir-git-branch.vercel.app";
const LLMS = llmsTxt(PREVIEW);

const flowing = (text: string) =>
  text
    .replaceAll(/<[^>]*>/gu, " ")
    .replaceAll(/[\s>]+/gu, " ")
    .replaceAll("&#x27;", "'");

const RETIRED_CLAIMS: readonly (readonly [string, RegExp])[] = [
  ["a plan of the person's own", /\bown (?:[\w-]+ ){0,4}plan\b|\bClaude plan\b|\bChatGPT plan\b/iu],
  ["an optional account", /\boptional account\b|\baccount is optional\b/iu],
  ["no cloud behind the workspace", /\bno cloud request\b/iu],
  ["a folder the person owns", /\bfolders? (?:you|they) (?:own|choose)\b|\bfiles you own\b/iu],
  [
    "plain files on the Mac",
    /\bplain (?:files|markdown)\b|\bfolder on (?:your|the user's) Mac\b/iu,
  ],
  ["a folder opened in place", /\bObsidian folder opens\b/iu],
  ["a 10 MB limit on files", /\b10 MB\b/u],
  ["no model call through us", /\bnever routes a model call\b/iu],
  ["the app and agent on the Mac alone", /\bruns? on (?:your|that) Mac\b/iu],
  ["the Mac as where data starts", /\bleaves? (?:your|the user's) Mac\b/iu],
  ["a workspace on the Mac alone", /\bworkspace on your Mac\b/iu],
  ["a copy of the workspace on the phone", /\bkeeps? a copy\b|\bcopy of every item\b/iu],
];

const claimsIn = (text: string) =>
  RETIRED_CLAIMS.flatMap(([claim, pattern]) => (pattern.test(flowing(text)) ? [claim] : []));

describe("the site's markdown", () => {
  for (const [_page, markdown] of [
    ["home", homeMarkdown],
    ["about", aboutMarkdown],
    ["contact", contactMarkdown],
  ] as const) {
    it(`${_page} opens with one h1 and carries real content`, () => {
      assert.strictEqual(markdown.startsWith("# "), true);
      assert.strictEqual(markdown.match(/^# /gmu)?.length, 1);
      assert.ok(markdown.length > MIN_CHARS);
    });
  }

  for (const [_page, markdown] of [
    ["home", homeMarkdown],
    ["about", aboutMarkdown],
    ["contact", contactMarkdown],
    ["llms.txt", LLMS],
  ] as const) {
    it(`${_page} makes none of the replaced product's claims`, () => {
      assert.deepStrictEqual(claimsIn(markdown), []);
    });
  }

  for (const [_page, markdown] of [
    ["home", homeMarkdown],
    ["about", aboutMarkdown],
    ["llms.txt", LLMS],
  ] as const) {
    it(`${_page} says what the product is`, () => {
      const text = flowing(markdown);
      assert.match(text, /\baccount is required\b/iu);
      assert.match(text, /\bfirst 1 GB is free\b/iu);
      assert.match(text, /\bkeeps what (?:you last opened|it last read)\b/iu);
      assert.match(text, /\bwith no connection\b/iu);
      assert.match(text, /\bagent is built in\b|\bbuilt-in (?:AI )?agent\b/iu);
      assert.match(text, /\b100 MB\b/u);
      assert.match(text, /\bcloud reads\b/iu);
    });
  }

  it("gives the contact email", () => {
    assert.ok(contactMarkdown.includes(siteConfig.contact.email));
  });

  for (const [_page, markdown] of [
    ["home", homeMarkdown],
    ["llms.txt", LLMS],
  ] as const) {
    it(`${_page} links the workspace`, () => {
      assert.ok(markdown.includes(`(${siteConfig.url}/workspace)`));
    });
  }

  it("shapes llms.txt per llmstxt.org with when-to-use guidance", () => {
    assert.match(LLMS, /^# Inteligir\n\n> /u);
    assert.ok(LLMS.includes("## When to use Inteligir"));
    assert.ok(LLMS.includes(`${siteConfig.url}/sitemap.xml`));
  });

  it("sends an agent to the connector of the deployment it asked, and every reader to the site", () => {
    assert.ok(LLMS.includes(`${PREVIEW}/mcp`));
    assert.ok(!LLMS.includes(`${siteConfig.url}/mcp`));
    assert.ok(LLMS.includes(`(${siteConfig.url}/privacy)`));
  });

  for (const path of ["/privacy", "/terms"] as const) {
    it(`lists the legal page ${path} in the sitemap`, () => {
      assert.ok(SITEMAP_PATHS.includes(path));
    });
  }

  for (const path of ["/privacy", "/terms"]) {
    it(`links the legal page ${path} from the home page and llms.txt`, () => {
      assert.ok(homeMarkdown.includes(`(${siteConfig.url}${path})`));
      assert.ok(LLMS.includes(`(${siteConfig.url}${path})`));
    });
  }

  it("points a 404 at recovery links", () => {
    const body = notFoundMarkdown("/nope");
    assert.ok(body.includes("`/nope`"));
    assert.ok(body.includes(`${siteConfig.url}/llms.txt`));
    assert.ok(body.includes(`${siteConfig.url}/sitemap.xml`));
  });
});

describe("what a page says about the product", () => {
  for (const [_path, description] of Object.values(PAGES).map(
    (page) => [page.path, page.description] as const,
  )) {
    it(`${_path} describes itself in the product's terms`, () => {
      assert.deepStrictEqual(claimsIn(description), []);
    });
  }

  it("describes the site and the app in the product's terms", () => {
    assert.deepStrictEqual(claimsIn(siteConfig.description), []);
    assert.deepStrictEqual(claimsIn(JSON.stringify(siteGraph())), []);
  });
});

describe("the JSON-LD graph", () => {
  const graph = siteGraph()["@graph"];

  it("names the organization, the website and the app", () => {
    assert.deepStrictEqual(
      graph.map((node) => node["@type"]),
      ["Organization", "WebSite", "SoftwareApplication"],
    );

    for (const node of graph) {
      assert.strictEqual(node.name, siteConfig.name);
      assert.strictEqual(node.url, siteConfig.url);
    }
  });

  it("gives the organization a contact point", () => {
    assert.strictEqual(graph[0]?.contactPoint?.email, siteConfig.contact.email);
  });
});
