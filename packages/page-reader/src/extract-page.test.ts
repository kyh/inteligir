import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { itemView } from "@repo/editor/headless/codec/item-view";
import { FILL_LIMITS } from "@repo/contract/items/link-fill";
import { deriveBody } from "@repo/contract/workspace/derive-item";
import type { WorkspaceBlock, WorkspaceNode } from "@repo/contract/workspace/workspace-nodes";

import { extractPage } from "./extract-page.ts";
import { readHtml } from "./read-html.ts";
import { longPage } from "./test-support/long-page.test-utils.ts";

const SCRIPT_SCHEME = ["java", "script:"].join("");

const CORPUS = path.join(import.meta.dirname, "test-support/corpus");
const PAGE_URL = "https://pages.example/posts/item";

const page = (name: string) => readFileSync(path.join(CORPUS, `${name}.html`), "utf-8");

const extracted = (name: string) =>
  extractPage({ html: page(name), prefer: "article", url: PAGE_URL });

const counter = () => {
  let next = 0;

  return (() => {
    next += 1;

    return `page${String(next)}`;
  }) satisfies () => string;
};

const readOf = (html: string, prefer: "article" | "description" = "article") =>
  readHtml({ html, prefer, url: PAGE_URL }, counter());

const read = (name: string) => readOf(page(name));

const written = (blocks: readonly WorkspaceBlock[]) =>
  itemView(
    blocks.map((block) => ({ block, section: "article" })),
    { title: () => null },
  ).markdown;

const wordsOf = (blocks: readonly WorkspaceBlock[]) => {
  const { text } = deriveBody(blocks.map((block) => ({ block, section: "article" })));

  return text === "" ? "" : `${text}\n`;
};

const typesIn = (blocks: readonly WorkspaceNode[]) => {
  const types = new Set<string>();
  const pending = [...blocks];

  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if ("text" in node) {
      types.add("text");
    } else {
      types.add(node.type);
      pending.push(...node.children);
    }
  }

  return types;
};

const articlePage = (markup: string) =>
  `<html><body><article><h1>A page</h1><p>An opening paragraph of ordinary prose, long enough for the reader to take the article as the page's readable part.</p>${markup}<p>A closing paragraph of ordinary prose, as long as the first, so the article ends in words.</p></article></body></html>`;

describe("page meta", () => {
  it("reads the extractor's facts and the head's covers, the secure image first", () => {
    const { facts } = extracted("blog-post");
    assert.strictEqual(facts.title, "Keep your notes in files");
    assert.strictEqual(facts.site, "Field Notes");
    assert.strictEqual(facts.description, "A short argument for plain files over databases.");
    assert.deepStrictEqual(facts.images, [
      "https://cdn.fieldnotes.example/cover@2x.jpg",
      "https://pages.example/images/cover.jpg",
    ]);
    assert.strictEqual(facts.author, "Ada Lindqvist");
    assert.strictEqual(facts.published, "2024-03-04");
    assert.strictEqual(facts.lang, "en");
  });

  it("keeps the day an ISO time was written in, not UTC's", () => {
    const html = `<html><head><meta property="article:published_time" content="2024-03-05T20:30:00-08:00"></head><body></body></html>`;
    assert.strictEqual(
      extractPage({ html, prefer: "article", url: PAGE_URL }).facts.published,
      "2024-03-05",
    );
  });

  it("reads twitter tags and a JSON-LD @graph with several authors", () => {
    const { facts } = extracted("news-article");
    assert.strictEqual(facts.title, "Harbour bridge reopens after two years of repairs");
    assert.strictEqual(facts.site, "The Coastal Herald");
    assert.strictEqual(facts.author, "Maya Okafor, Tom Reyes");
    assert.strictEqual(facts.published, "2025-11-02");
    assert.deepStrictEqual(facts.images, [
      "https://img.coastalherald.example/bridge.png",
      "https://img.coastalherald.example/bridge-wide.jpg",
    ]);
  });

  it("falls back to the application name, the description meta and the bare <title>", () => {
    assert.partialDeepStrictEqual(extracted("docs-page").facts, {
      description: "How to configure the sync daemon's interval, paths and conflict policy.",
      site: "Tidepool Docs",
      title: "Configuring the sync daemon",
    });
    assert.partialDeepStrictEqual(extracted("bare-title").facts, {
      author: null,
      description: null,
      images: [],
      site: null,
      title: "A page with only a title",
    });
    assert.deepStrictEqual(extracted("bare-title").facts.images, []);
  });

  it("keeps the head's title and description when the extractor gives up on a page nested past it", () => {
    const html = `<html><head><title>A deep page</title><meta name="description" content="Words far down."></head><body>${"<div>".repeat(300)}<p>deep words</p>${"</div>".repeat(300)}</body></html>`;
    assert.partialDeepStrictEqual(extractPage({ html, prefer: "article", url: PAGE_URL }).facts, {
      description: "Words far down.",
      title: "A deep page",
    });
  });

  it("finds the oEmbed discovery link and a video's description", () => {
    const { facts } = extracted("video-page");
    assert.strictEqual(
      facts.oembed,
      "https://vidtube.example/oembed?url=https%3A%2F%2Fvidtube.example%2Fwatch%3Fv%3Dabc123",
    );
    assert.strictEqual(facts.site, "VidTube");
  });

  it("takes no in-page anchor for a picture", () => {
    const html = `<html><head><meta property="og:image" content="#top"></head><body></body></html>`;
    assert.deepStrictEqual(
      extractPage({ html, prefer: "article", url: PAGE_URL }).facts.images,
      [],
    );
  });

  it("drops a script url among the images", () => {
    assert.deepStrictEqual(extracted("script-heavy").facts.images, [
      "https://cdn.app.example/v4.png",
    ]);
  });
});

describe("the article", () => {
  it("keeps the prose, absolute links, a fenced code block and the picture, and none of the chrome", () => {
    const article = written(read("blog-post").article.blocks);
    assert.ok(article.includes("## What a file buys you"));
    assert.ok(article.includes("[Unix philosophy](https://en.wikipedia.org/wiki/Unix_philosophy)"));
    assert.ok(article.includes("(https://pages.example/posts/plain-text)"));
    assert.ok(article.includes("```markdown\n# Groceries"));
    assert.ok(
      article.includes("![A shelf of paper notebooks](https://pages.example/images/shelf.jpg)"),
    );
    assert.ok(article.includes("> Write programs to handle text streams"));

    for (const chrome of ["Subscribe", "Archive", "window.track", "One more post"]) {
      assert.ok(!article.includes(chrome), chrome);
    }
  });

  it("spells a plain table as GFM and flattens one with spans or blocks", () => {
    assert.match(written(read("news-article").article.blocks), /^\| Year \| Event +\|$/mu);
    const timetable = written(read("complex-table").article.blocks);
    assert.ok(!timetable.includes("|"));
    assert.ok(timetable.includes("North Quay · 05:40 · 07:10"));
  });

  it("keeps code languages, nested lists and inline code, in a table's cell too", () => {
    const article = written(read("docs-page").article.blocks);
    assert.match(article, /^\| `interval` +\| 60 /mu);
    assert.ok(article.includes("```toml\ninterval = 30"));
    assert.ok(article.includes("`~/.config/tidepool/sync.toml`"));
    assert.match(article, /- On macOS it lives under your home folder\./u);
  });

  it("never names one of the dialect's own fenced blocks as a code block's language", () => {
    const { blocks } = read("docs-page").article;
    const article = written(blocks);
    assert.ok(article.includes("```\n<b>Synced</b> at noon\n```"));
    assert.ok(article.includes('```\n{"type": "bar"}\n```'));
    assert.ok(!article.toLowerCase().includes("```inteligir-"));
    assert.deepStrictEqual(
      [...typesIn(blocks)].filter((type) => type.endsWith("_block") && type !== "code_block"),
      [],
    );
  });

  it("reads a definition list as a list, each term with its definition under it", () => {
    assert.ok(
      written(read("docs-page").article.blocks).includes(
        "- The daemon exits at once\n\n  Check the file for a syntax error; the log names the line.",
      ),
    );
  });

  it("keeps nothing a script, a frame, an object or a form put there", () => {
    const article = written(read("script-heavy").article.blocks);
    assert.ok(article.includes("offline mode"));

    for (const hostile of [
      "injected",
      SCRIPT_SCHEME,
      "ads.example",
      "Tell us what you think",
      "plugin.swf",
    ]) {
      assert.ok(!article.includes(hostile), hostile);
    }
  });

  it("reads a video's description as its article when asked to", () => {
    const video = readOf(page("video-page"), "description");
    assert.strictEqual(video.rung, "text");
    assert.deepStrictEqual(video.article.blocks, [
      {
        children: [{ text: "A quick guide to a first loaf: starter, dough, fold, bake." }],
        id: "page1",
        type: "p",
      },
    ]);
  });

  it("keeps a table's caption before the table, and reads such a page as its tree", () => {
    const captioned = readOf(
      articlePage(
        `<table><caption>Departures from North Quay on weekdays, before the summer timetable starts in June</caption><tr><th>Ferry</th><th>Leaves</th></tr><tr><td>Morning</td><td>05:40</td></tr></table>`,
      ),
    );

    assert.strictEqual(captioned.rung, "rich");
    assert.match(
      written(captioned.article.blocks),
      /Departures from North Quay on weekdays, before the summer timetable starts in June\n\n\| Ferry/u,
    );
  });

  it("hands the reader a list item's paragraphs and its nested lists, less a short list it reads as a blog's metadata", () => {
    const { readable } = extracted("nested-lists");

    if (readable.kind !== "content") {
      throw new Error("the extractor gave up on the page");
    }

    for (const kept of [
      "Seeing it all at once",
      "Sleeping bag and pad at the bottom",
      "One spare shirt",
      'href="#the-steps"',
      'src="data:image/png;base64,',
    ]) {
      assert.ok(readable.html.includes(kept), kept);
    }

    for (const dropped of ["Water filter", "Headlamp with fresh batteries", "First aid kit"]) {
      assert.ok(!readable.html.includes(dropped), dropped);
    }
  });

  it("reads a list item's paragraphs and the lists under it at their depth, an in-page link as its words and an inline picture as its alt", () => {
    const { blocks } = read("nested-lists").article;

    const textOf: (node: WorkspaceNode) => string = (node: WorkspaceNode) =>
      "text" in node ? node.text : node.children.map(textOf).join("");

    const blockOf = (words: string) => blocks.find((block) => textOf(block).startsWith(words));

    assert.partialDeepStrictEqual(blockOf("Lay everything out"), {
      indent: 1,
      listStyleType: "decimal",
    });
    assert.partialDeepStrictEqual(blockOf("Seeing it all at once"), { indent: 2, type: "p" });
    assert.partialDeepStrictEqual(blockOf("Sleeping bag and pad"), {
      indent: 2,
      listStyleType: "disc",
    });
    assert.partialDeepStrictEqual(blockOf("One spare shirt"), { indent: 3, listStyleType: "disc" });
    assert.partialDeepStrictEqual(blockOf("Weigh the pack"), { indent: 1, listStart: 3 });
    assert.partialDeepStrictEqual(blockOf("A loaded pack on a scale"), { indent: 2, type: "p" });
    assert.strictEqual(typesIn(blocks).has("a"), false);
    assert.ok(!JSON.stringify(blocks).includes("data:"));
  });

  it("keeps an in-page link as its words", () => {
    assert.ok(
      written(
        readOf(
          articlePage(
            `<p>See <a href="#section-two">the second section</a> or <a href="/next">the next page</a>.</p>`,
          ),
        ).article.blocks,
      ).includes("See the second section or [the next page](https://pages.example/next)."),
    );
  });
});

describe("the article's budget", () => {
  it("keeps a long page's leading paragraphs, whole, within the budget", () => {
    const long = longPage(FILL_LIMITS.articleBytes * 2);
    const article = wordsOf(readOf(long.html).article.blocks);
    assert.ok(article.includes("Paragraph 0 opens with"));
    assert.ok(!article.includes(`Paragraph ${String(long.paragraphs - 1)} opens`));
    assert.strictEqual(article.trimEnd().endsWith("ordinary prose."), true);
    assert.ok(article.length < FILL_LIMITS.articleBytes);
    assert.ok(article.length > FILL_LIMITS.articleBytes / 3);
  });

  it("opens one wrapper past the budget rather than losing the whole page", () => {
    const long = longPage(FILL_LIMITS.articleBytes * 2);

    const wrapped = long.html
      .replace("<article>", "<article><div><div>")
      .replace("</article>", "</div></div></article>");

    const article = wordsOf(readOf(wrapped).article.blocks);
    assert.ok(article.includes("Paragraph 0 opens with"));
    assert.ok(!article.includes(`Paragraph ${String(long.paragraphs - 1)} opens`));
  });

  it("leaves a page within the budget whole", () => {
    const short = longPage(FILL_LIMITS.articleBytes / 4);
    assert.ok(
      wordsOf(readOf(short.html).article.blocks).includes(
        `Paragraph ${String(short.paragraphs - 1)} opens`,
      ),
    );
  });
});

describe("a page's text the dialect would read as its own", () => {
  const { blocks } = read("dialect-hazards").article;
  const text = wordsOf(blocks);

  for (const literal of [
    "{{x}}",
    "{{ user.name }}",
    "@2026-01-02",
    "%% hidden %%",
    ":::tabs",
    "$$5",
    "$x$",
    "<div>",
    "&copy;",
    "~x~",
    "[[x]]",
    "==this==",
    "%%i:abc:start%%",
  ]) {
    it(`${literal} stays text`, () => {
      assert.ok(text.includes(literal));
    });
  }

  it("reads as nothing but paragraphs of text", () => {
    assert.deepStrictEqual([...typesIn(blocks)].toSorted(), ["p", "text"]);
  });
});

describe("a page with no words", () => {
  for (const [name, html] of [
    ["an empty body", "<html><body></body></html>"],
    [
      "a script-only shell",
      `<html><body><div id="app"></div><script>boot()</script></body></html>`,
    ],
    [
      "an empty page nested past the extractor",
      `<html><body>${"<div>".repeat(300)}${"</div>".repeat(300)}</body></html>`,
    ],
  ] as const) {
    it(`is not read when it is ${name}`, () => {
      const { article, rung } = readOf(html);
      assert.strictEqual(rung, null);
      assert.deepStrictEqual(article.blocks, []);
    });
  }
});

describe("a page the tree cannot hold", () => {
  it("reads as its words when the page nests past any recursion", () => {
    const depth = 3000;

    const deep = readOf(
      `<html><body><article>${"<blockquote>".repeat(depth)}deep words here${"</blockquote>".repeat(depth)}<p>after them</p></article></body></html>`,
    );

    assert.strictEqual(deep.rung, "text");
    assert.strictEqual(wordsOf(deep.article.blocks), "deep words here\nafter them\n");
  });

  for (const [_name, open, close, rung] of [
    ["sections", "<div>", "</div>", "rich"],
    ["marks", "<em>", "</em>", "rich"],
    ["quotes", "<blockquote>", "</blockquote>", "text"],
  ] as const) {
    it(`keeps the words under 250 nested ${_name}`, () => {
      const deep = readOf(
        articlePage(`${open.repeat(250)}<p>deep words here</p>${close.repeat(250)}`),
      );

      assert.strictEqual(deep.rung, rung);
      assert.ok(wordsOf(deep.article.blocks).includes("deep words here"));
    });
  }

  it("reads as its words when the tree would lose them to a block no store takes", () => {
    const depth = 40;

    const quoted = readOf(
      articlePage(
        `${"<blockquote>".repeat(depth)}<p>Words quoted deeper than a block may nest, which the page still says and the article still keeps, every one of them.</p>${"</blockquote>".repeat(depth)}`,
      ),
    );

    assert.strictEqual(quoted.rung, "text");
    assert.ok(wordsOf(quoted.article.blocks).includes("Words quoted deeper than a block may nest"));
    assert.deepStrictEqual([...typesIn(quoted.article.blocks)].toSorted(), ["p", "text"]);
  });
});

describe("every corpus page", () => {
  const names = readdirSync(CORPUS)
    .filter((file) => file.endsWith(".html"))
    .map((file) => file.slice(0, -".html".length))
    .toSorted();

  const wordless = new Set(["video-page"]);

  for (const name of names) {
    it(`${name} reads as the words its snapshot holds, read as a tree`, (t) => {
      const { article, rung } = read(name);
      assert.strictEqual(rung, wordless.has(name) ? null : "rich");
      assert.strictEqual(article.refused, 0);
      t.assert.fileSnapshot(wordsOf(article.blocks), path.join(CORPUS, `${name}.article.txt`), {
        serializers: [String],
      });
    });
  }

  for (const name of names) {
    it(`${name} names every block with the host's ids, in order`, () => {
      const { blocks } = read(name).article;
      assert.deepStrictEqual(
        blocks.map((block) => block.id),
        blocks.map((_, index) => `page${String(index + 1)}`),
      );
    });
  }

  it("keeps a page's hashtag and highlight spelling as the page's text", () => {
    const { blocks } = readOf(
      "<html><body><article><p>A post about #rust with ==marks== and a %%note%% in it, longer than a line.</p></article></body></html>",
    ).article;

    const stored = JSON.stringify(blocks);
    assert.ok(!stored.includes('"tag"'));
    assert.ok(stored.includes("#rust"));
  });
});
