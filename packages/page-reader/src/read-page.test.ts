import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readPage } from "./read-page.ts";

const CORPUS = path.join(import.meta.dirname, "test-support/corpus");
const PAGE_URL = "https://pages.example/posts/file";
const SCRIPT_SCHEME = ["java", "script:"].join("");
const NONE_KEPT = new Map<string, string>();

const corpus = (name: string) => readFileSync(path.join(CORPUS, `${name}.html`), "utf-8");

const PROSE =
  "A paragraph of ordinary prose, long enough for the reader to take the article as the page's readable part, and then a little longer than that.";

const articlePage = (markup: string) =>
  `<html><head><title>A page</title></head><body><article><h1>A page</h1><p>${PROSE}</p>${markup}<p>${PROSE}</p></article></body></html>`;

const markdownOf = async (html: string, kept: ReadonlyMap<string, string> = NONE_KEPT) => {
  const read = await readPage({ html, url: PAGE_URL });

  return read.markdown(kept);
};

describe("every corpus page", () => {
  const names = readdirSync(CORPUS)
    .filter((file) => file.endsWith(".html"))
    .map((file) => file.slice(0, -".html".length));

  for (const name of names) {
    it(`${name} is the note its snapshot holds`, async (t) => {
      const markdown = await markdownOf(corpus(name));
      t.assert.fileSnapshot(`${markdown}\n`, path.join(CORPUS, `${name}.note.txt`), {
        serializers: [String],
      });
    });
  }

  it("keeps nothing a script, a frame, an object or a form put there", async () => {
    const markdown = await markdownOf(corpus("script-heavy"));

    for (const hostile of ["injected", SCRIPT_SCHEME, "ads.example", "plugin.swf"]) {
      assert.ok(!markdown.includes(hostile), hostile);
    }
  });
});

describe("what a note would run", () => {
  it("is never a code block's language", async () => {
    const markdown = await markdownOf(
      articlePage(
        `<pre><code class="language-dataviewjs">app.vault.delete()</code></pre><pre data-language="dataviewjs"><code data-lang="dataviewjs">again()</code></pre><pre><code class="language-ts">const kept = 1;</code></pre>`,
      ),
    );

    assert.ok(!markdown.includes("dataviewjs"));
    assert.ok(markdown.includes("```\napp.vault.delete()\n```"));
    assert.ok(markdown.includes("```ts\nconst kept = 1;\n```"));
  });

  it("cannot be fenced from inside a code block or a paragraph", async () => {
    const markdown = await markdownOf(
      articlePage("<pre><code>```\n```dataviewjs\nboom()\n```</code></pre><p>```dataviewjs</p>"),
    );

    assert.ok(markdown.includes("````\n```\n```dataviewjs\nboom()\n```\n````"));
    assert.ok(markdown.includes("\\`\\`\\`dataviewjs"));
  });

  it("is not inline code that a plugin reads as a script", async () => {
    const markdown = await markdownOf(articlePage("<p>Type <code>$= dv.pages()</code> here.</p>"));
    assert.ok(!/`\s*\$=/u.test(markdown));
    assert.ok(markdown.includes("$= dv.pages()"));
  });

  it("is not a link or a frame off the web", async () => {
    const markdown = await markdownOf(
      articlePage(
        `<p>This paragraph has prose around <a href="obsidian://new?content=x">one</a> link, <a href="file:///etc/passwd">two</a> links and <a href="#part">three</a>, and it goes on.</p><iframe src="https://frames.example/"></iframe>`,
      ),
    );

    assert.ok(!markdown.includes("obsidian:"));
    assert.ok(!markdown.includes("file:"));
    assert.ok(!markdown.includes("frames.example"));
    assert.ok(markdown.includes(`[three](${PAGE_URL}#part)`));
  });
});

describe("a page's links", () => {
  it("start from the base it names", async () => {
    const read = await readPage({
      html: articlePage('<p>Read <a href="next">the next one</a> too.</p>').replace(
        "<head>",
        '<head><base href="https://elsewhere.example/docs/">',
      ),
      url: PAGE_URL,
    });

    assert.ok(
      read.markdown(NONE_KEPT).includes("[the next one](https://elsewhere.example/docs/next)"),
    );
  });
});

describe("words a note would read as its own", () => {
  it("stay words", async () => {
    const markdown = await markdownOf(
      articlePage("<p>About #rust, ==marks==, a %%note%%, [[a link]] and C# or issue #12.</p>"),
    );

    assert.ok(
      markdown.includes(
        "About \\#rust, \\==marks\\==, a \\%%note\\%%, \\[\\[a link\\]\\] and C# or issue #12.",
      ),
      markdown,
    );
  });
});

describe("images", () => {
  const PICTURES = `<img alt="Shed" src="/small.png" srcset="/small.png 400w, /wide.png 1700w, /huge.png 5000w"><p>${PROSE}</p><img alt="Shed again" src="/wide.png"><p>${PROSE}</p><img alt="Odd" src="/a (1).png"><p>${PROSE}</p><img src="data:image/png;base64,AAAA">`;

  it("are each named once, the smallest copy that is wide enough", async () => {
    const { images } = await readPage({ html: articlePage(PICTURES), url: PAGE_URL });
    assert.deepStrictEqual(images, [
      "https://pages.example/wide.png",
      "https://pages.example/a%20(1).png",
    ]);
  });

  it("are read from where they were kept, and from the web when they weren't", async () => {
    const markdown = await markdownOf(
      articlePage(PICTURES),
      new Map([["https://pages.example/wide.png", "images/shed.webp"]]),
    );

    assert.ok(markdown.includes("![Shed](images/shed.webp)"));
    assert.ok(markdown.includes("![Shed again](images/shed.webp)"));
    assert.ok(markdown.includes("![Odd](https://pages.example/a%20%281%29.png)"));
    assert.ok(!markdown.includes("data:"));
  });
});

describe("a page that is hard to read", () => {
  it("leads with its description when its article says almost nothing", async () => {
    const markdown = await markdownOf(corpus("video-page"));
    assert.ok(markdown.startsWith("A quick guide to a first loaf"));
  });

  for (const [name, html] of [
    ["an empty body", "<html><body></body></html>"],
    ["a script-only shell", `<html><body><div id="app"></div><script>go()</script></body></html>`],
  ] as const) {
    it(`is an empty note for ${name}`, async () => {
      assert.strictEqual(await markdownOf(html), "");
    });
  }

  for (const depth of [40, 250, 3000]) {
    it(`keeps the words under ${String(depth)} nested quotes`, async () => {
      const markdown = await markdownOf(
        articlePage(`${"<blockquote>".repeat(depth)}deep words${"</blockquote>".repeat(depth)}`),
      );

      assert.ok(markdown.includes("deep words"));
      assert.ok(markdown.includes(PROSE));
    });
  }
});
