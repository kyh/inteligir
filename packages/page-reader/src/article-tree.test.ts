import type { Nodes, Root } from "mdast";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FILL_LIMITS } from "@repo/contract/items/link-fill";
import { articleBlocks } from "@repo/editor/headless/codec/item-markdown";

import { articleMdast, articleTree } from "./article-tree.ts";
import { HAST, wordsOf } from "./page-words.ts";

const SCRIPT_SCHEME = ["java", "script:"].join("");

const PAGE_URL = "https://pages.example/posts/item";

const treeOf = (html: string) => articleMdast(articleTree(html), PAGE_URL);

const nodesOf = (root: Root) => {
  const all: Nodes[] = [];
  const pending: Nodes[] = [root];

  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    const { position: _position, ...rest } = node;
    all.push(rest);

    if ("children" in node) {
      pending.push(...node.children.toReversed());
    }
  }

  return all;
};

const blocksIn = (html: string) =>
  (articleBlocks(treeOf(html), () => "id")?.blocks ?? []).map(({ id: _id, ...block }) => block);

const thumb = {
  caption: [{ text: "A thumb" }],
  children: [{ text: "" }],
  type: "img",
  url: "https://pages.example/thumb.png",
};

const post = (words: { text: string; bold?: true }[]) => ({
  children: [{ children: words, type: "a", url: "https://pages.example/post" }],
  type: "p",
});

const linksIn = (html: string) =>
  nodesOf(treeOf(html)).flatMap((node) => (node.type === "link" ? [node.url] : []));

const picturesIn = (html: string) =>
  nodesOf(treeOf(html)).flatMap((node) => (node.type === "image" ? [node.url] : []));

const textIn = (html: string) =>
  nodesOf(treeOf(html))
    .flatMap((node) => (node.type === "text" ? [node.value] : []))
    .join("");

const kindsIn = (html: string) => nodesOf(treeOf(html)).map((node) => node.type);

const rowsIn = (html: string) =>
  nodesOf(treeOf(html))
    .flatMap((node) => (node.type === "tableRow" ? [node] : []))
    .map((row) =>
      row.children.map((cell) =>
        cell.children.map((child) => (child.type === "text" ? child.value : "")).join(""),
      ),
    );

describe("what a page may write", () => {
  for (const href of [
    "#section-two",
    `${SCRIPT_SCHEME}alert(1)`,
    "mention:0190a0a0-0000-7000-8000-000000000001",
    "data:text/html,<b>x</b>",
    "mailto:someone@pages.example",
  ]) {
    it(`a link to ${href} is its words`, () => {
      const html = `<p>Read <a href="${href}">these words</a> on.</p>`;
      assert.deepStrictEqual(linksIn(html), []);
      assert.strictEqual(textIn(html), "Read these words on.");
    });
  }

  it("a link to the web is absolute against the page, whatever base the page names", () => {
    assert.deepStrictEqual(
      linksIn(
        `<base href="https://elsewhere.example/"><p><a href="/next">Next</a> and <a href="https://other.example/a?b=c">other</a></p>`,
      ),
      ["https://pages.example/next", "https://other.example/a?b=c"],
    );
  });

  it("a base no address can stand on fails no read", () => {
    assert.deepStrictEqual(linksIn(`<base href="//[bad"><p><a href="/next">Next</a></p>`), [
      "https://pages.example/next",
    ]);
  });

  it("a picture is one by a web address, and its alt anywhere else", () => {
    const html = `<p><img src="/shelf.jpg" alt="A shelf"></p><p><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Drawn inline"></p><p><img alt="No address"></p><p><image src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="An old tag"></p>`;
    assert.deepStrictEqual(picturesIn(html), ["https://pages.example/shelf.jpg"]);
    assert.strictEqual(textIn(html), "Drawn inlineNo addressAn old tag");
  });

  it("a picture anywhere inside a link stands before the link's words, and alone where it has none", () => {
    assert.deepStrictEqual(
      blocksIn(`<p><a href="/big"><img src="/thumb.png" alt="A thumb"></a></p>`),
      [thumb],
    );
    assert.deepStrictEqual(
      blocksIn(`<p><a href="/post"><img src="/thumb.png" alt="A thumb"> Read the post</a></p>`),
      [thumb, post([{ text: " Read the post" }])],
    );
    assert.deepStrictEqual(
      blocksIn(
        `<p><a href="/post"><strong><img src="/thumb.png" alt="A thumb"> Read</strong> the post</a></p>`,
      ),
      [thumb, post([{ bold: true, text: " Read" }, { text: " the post" }])],
    );
  });

  it("a table of plain rows is headed by its first, and one with a head by that", () => {
    assert.deepStrictEqual(
      rowsIn(`<table><tr><td>a1</td><td>b1</td></tr><tr><td>a2</td><td>b2</td></tr></table>`),
      [
        ["a1", "b1"],
        ["a2", "b2"],
      ],
    );
    assert.deepStrictEqual(
      rowsIn(
        `<table><thead><tr><th>Name</th><th>Value</th></tr></thead><tr><td>x</td><td>1</td></tr></table>`,
      ),
      [
        ["Name", "Value"],
        ["x", "1"],
      ],
    );
  });

  it("a table's caption is a paragraph before the table, whether GFM spells it or not", () => {
    const caption = "<caption>Ferries from <em>North Quay</em></caption>";
    const rows = "<tr><td>a1</td><td>b1</td></tr><tr><td>a2</td><td>b2</td></tr>";
    const lead = ["root", "paragraph", "text", "emphasis", "text"];
    const plain = `<table>${caption}${rows}</table>`;
    assert.deepStrictEqual(kindsIn(plain).slice(0, 6), [...lead, "table"]);
    const spanned = `<table>${caption}<tr><td colspan="2">Monday</td></tr>${rows}</table>`;
    assert.deepStrictEqual(kindsIn(spanned).slice(0, 6), [...lead, "paragraph"]);

    for (const html of [plain, spanned]) {
      assert.strictEqual(textIn(html).startsWith("Ferries from North Quay"), true);
    }
  });

  it("code keeps its language, unless that names one of the dialect's own fenced blocks", () => {
    const code = nodesOf(
      treeOf(
        `<pre><code class="language-toml">a = 1</code></pre><pre><code class="language-inteligir-html">&lt;b&gt;x&lt;/b&gt;</code></pre><pre><code class="language-Inteligir-Chart">{}</code></pre>`,
      ),
    ).flatMap((node) => (node.type === "code" ? [node] : []));

    assert.deepStrictEqual(code, [
      { lang: "toml", meta: null, type: "code", value: "a = 1" },
      { lang: null, meta: null, type: "code", value: "<b>x</b>" },
      { lang: null, meta: null, type: "code", value: "{}" },
    ]);
  });

  it("nothing a comment, a script or a form holds, and a formula's words", () => {
    const html = `<p>Mass and energy: <math><mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup></math>.</p><!-- a note to self --><script>window.injected = 1</script><form><p>Tell us what you think</p><input value="typed"></form>`;
    assert.strictEqual(textIn(html), "Mass and energy: E=mc2.");
    assert.deepStrictEqual(
      new Set(nodesOf(treeOf(html)).map((node) => node.type)),
      new Set(["root", "paragraph", "text"]),
    );
  });

  it("only what markdown's own tree names, whatever the page spells", () => {
    const html = `<p>{{x}} :date[2026-01-02] $$x$$ [[Page]] ==mark== %%note%% #tag</p><p>:::tabs</p><blockquote><p>[!NOTE]</p><p>quoted</p></blockquote>`;
    assert.deepStrictEqual(
      new Set(nodesOf(treeOf(html)).map((node) => node.type)),
      new Set(["root", "paragraph", "blockquote", "text"]),
    );
    assert.ok(
      textIn(html).includes("{{x}} :date[2026-01-02] $$x$$ [[Page]] ==mark== %%note%% #tag"),
    );
  });
});

const paragraph = (index: number) =>
  `<p>Paragraph ${String(index)} holds <a href="/notes/${String(index)}">a link</a> and closes with a plain sentence of ordinary prose.</p>`;

const paragraphs = (count: number) =>
  Array.from({ length: count }, (_, index) => paragraph(index)).join("");

describe("a readable part past the article's budget", () => {
  const count = Math.ceil((FILL_LIMITS.articleBytes * 2) / paragraph(0).length);

  it("is parsed only as far as the budget, and cut between whole blocks", () => {
    const html = paragraphs(count);
    const tree = articleTree(html);
    const end = tree.children.at(-1)?.position?.end.offset ?? 0;
    assert.ok(end <= FILL_LIMITS.articleBytes);
    assert.ok(end > FILL_LIMITS.articleBytes - 2 * paragraph(0).length);
    const words = wordsOf(tree, HAST);
    assert.strictEqual(words.length, tree.children.length);
    assert.strictEqual(
      words.every((text) => text.endsWith("ordinary prose.")),
      true,
    );
  });

  it("opens a wrapper the cut fell in, and keeps the blocks before it whole", () => {
    const tree = articleTree(
      `<section><div>${paragraphs(count)}</div></section><p>after the wrapper</p>`,
    );

    const words = wordsOf(tree, HAST);
    assert.ok(words.length > count / 3);
    assert.strictEqual(
      words.every((text) => text.endsWith("ordinary prose.")),
      true,
    );
  });

  it("drops one block that alone is past it", () => {
    const tree = articleTree(`<p>before</p><pre>${"x".repeat(FILL_LIMITS.articleBytes)}</pre>`);
    assert.deepStrictEqual(wordsOf(tree, HAST), ["before"]);
  });

  it("leaves a part within the budget whole", () => {
    const html = paragraphs(10);
    assert.strictEqual(wordsOf(articleTree(html), HAST).length, 10);
  });
});
