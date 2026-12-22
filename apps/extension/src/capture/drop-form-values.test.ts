import { parseHTML } from "linkedom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dropFormValues } from "./drop-form-values.ts";

describe("emptying a copied page's fields", () => {
  it("reaches the fields inside a shadow root written as a template", () => {
    const { document } = parseHTML(
      '<!doctype html><html><body><div><template shadowrootmode="open"><p>kept</p><input value="typed"><textarea>draft</textarea><div contenteditable>an email</div></template></div></body></html>',
    );

    const template = document.querySelector("template");
    assert.ok(template);

    // linkedom answers `content` with a fresh copy each time; a browser answers the one it holds.
    const { content } = template;
    Object.defineProperty(template, "content", { value: content });
    dropFormValues(document);

    assert.strictEqual(content.querySelector("p")?.textContent, "kept");
    assert.strictEqual(content.querySelector("input")?.hasAttribute("value"), false);
    assert.strictEqual(content.querySelector("textarea")?.textContent, "");
    assert.strictEqual(content.querySelector("[contenteditable]")?.textContent, "");
  });
});
