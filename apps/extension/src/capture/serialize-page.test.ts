import { parseHTML } from "linkedom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CAPTURE_HTML_MAX_CHARS, capturedPageSchema } from "./captured-page.ts";
import { serializePage } from "./serialize-page.ts";

const PAGE_URL = "https://example.test/articles/rendered";

const pageOf = (body: string, head = "", title = "A rendered page") => {
  const { document } = parseHTML(
    `<!doctype html><html><head><title>${title}</title>${head}</head><body>${body}</body></html>`,
    { location: new URL(PAGE_URL) },
  );

  Object.defineProperty(document, "URL", { value: PAGE_URL });

  return document;
};

const parsed = (html: string | null) => {
  assert.notStrictEqual(html, null);

  return parseHTML(html ?? "").document;
};

describe("the captured page", () => {
  it("is the rendered DOM with a doctype, its title and its address", () => {
    const doc = pageOf("<article><h1>Hello</h1><p>Built by script.</p></article>");
    const page = serializePage(doc);
    assert.strictEqual(page.html?.startsWith("<!doctype html>\n<html"), true);
    assert.strictEqual(page.title, "A rendered page");
    assert.strictEqual(page.url, PAGE_URL);
    assert.strictEqual(
      parsed(page.html).querySelector("article p")?.textContent,
      "Built by script.",
    );
  });

  it("drops every script but structured data, and leaves the live page as it was", () => {
    const doc = pageOf(
      '<script>steal()</script><script type="module">x()</script><script type=" Application/LD+JSON ">{"@type":"Article"}</script><p>text</p>',
    );

    const out = parsed(serializePage(doc).html);
    const scripts = [...out.querySelectorAll("script")];
    assert.deepStrictEqual(
      scripts.map((script) => script.textContent),
      ['{"@type":"Article"}'],
    );
    assert.strictEqual(doc.querySelectorAll("script").length, 3);
  });

  it("carries no form value or choice, typed or prefilled, but keeps a button's label", () => {
    const doc = pageOf(
      '<form><input name="q" value="prefilled"><input type="password" value="hunter2"><input type="submit" value="Search"><textarea>draft words</textarea><input type="checkbox" name="news" checked><select name="country"><option value="fr">France</option><option value="nz" selected>New Zealand</option></select></form>',
    );

    const typed = doc.querySelector("input");

    if (typed !== null) {
      typed.value = "typed by the person";
    }

    const html = serializePage(doc).html ?? "";
    assert.ok(!html.includes("prefilled"));
    assert.ok(!html.includes("hunter2"));
    assert.ok(!html.includes("typed by the person"));
    assert.ok(!html.includes("draft words"));
    const out = parsed(html);
    assert.strictEqual(out.querySelector('input[type="submit"]')?.getAttribute("value"), "Search");
    assert.strictEqual(out.querySelector('input[type="checkbox"]')?.hasAttribute("checked"), false);
    assert.deepStrictEqual(
      [...out.querySelectorAll("option")].map((option) => option.hasAttribute("selected")),
      [false, false],
    );
    assert.deepStrictEqual(
      [...out.querySelectorAll("option")].map((option) => option.value),
      ["fr", "nz"],
    );
  });

  it("empties every box a person types rich text into, keeping the page's own text", () => {
    const doc = pageOf(
      [
        "<article><p>The article.</p></article>",
        '<div contenteditable="true"><p>Dear Sam, half a reply</p></div>',
        '<div contenteditable=""><b>a comment</b></div>',
        '<div contenteditable="plaintext-only">a message</div>',
        '<div role="textbox">a field drawn by script</div>',
        '<div contenteditable="FALSE">kept, not editable</div>',
      ].join(""),
    );

    const html = serializePage(doc).html ?? "";
    assert.ok(html.includes("The article."));
    assert.ok(html.includes("kept, not editable"));

    for (const typed of ["half a reply", "a comment", "a message", "a field drawn by script"]) {
      assert.ok(!html.includes(typed));
    }
  });

  it("pins each image to the source the browser chose, as its one source", () => {
    const doc = pageOf(
      '<img src="placeholder.gif" srcset="small.jpg 1x, large.jpg 2x" sizes="50vw"><picture><source media="(min-width: 800px)" srcset="wide.jpg"><img src="narrow.jpg"></picture><img>',
    );

    const [chosen, inPicture, empty] = doc.querySelectorAll("img");

    if (chosen !== undefined && inPicture !== undefined && empty !== undefined) {
      Object.defineProperty(chosen, "currentSrc", { value: "https://example.test/large.jpg" });
      Object.defineProperty(inPicture, "currentSrc", { value: "https://example.test/wide.jpg" });
      Object.defineProperty(empty, "currentSrc", { value: "" });
    }

    const out = parsed(serializePage(doc).html);
    const images = [...out.querySelectorAll("img")];
    assert.deepStrictEqual(
      images.map((image) => image.getAttribute("src")),
      ["https://example.test/large.jpg", "https://example.test/wide.jpg", null],
    );
    assert.strictEqual(
      images.some((image) => image.hasAttribute("srcset") || image.hasAttribute("sizes")),
      false,
    );
    assert.strictEqual(out.querySelectorAll("source").length, 0);
  });

  it("names its base once, as the page resolved it, so relative links still resolve", () => {
    const doc = pageOf('<a href="next">next</a>', '<base href="https://old.test/">');
    const out = parsed(serializePage(doc).html);
    const bases = [...out.querySelectorAll("base")];
    assert.ok(doc.baseURI.startsWith("https://"));
    assert.deepStrictEqual(
      bases.map((base) => base.getAttribute("href")),
      [doc.baseURI],
    );
    assert.strictEqual(out.head.firstElementChild?.tagName, "BASE");
  });

  it("answers no html past the cap, so the cloud reads the page from its address", () => {
    const doc = pageOf(`<p>${"x".repeat(CAPTURE_HTML_MAX_CHARS)}</p>`);
    const page = serializePage(doc);
    assert.strictEqual(page.html, null);
    assert.strictEqual(page.title, "A rendered page");
  });

  it("answers its title as long as the page wrote it, which the worker reads and the save clips", () => {
    const doc = pageOf("<p>text</p>", "", "t".repeat(5000));
    const page = serializePage(doc);
    assert.strictEqual(page.title.length, 5000);
    assert.strictEqual(capturedPageSchema.safeParse(page).success, true);
  });
});
