import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TElement } from "platejs";

import { ALERT_VARIANTS } from "@repo/contract/workspace/workspace-nodes";

import {
  meaningOf,
  readValue,
  rewrite,
  writeValue,
} from "../../test-support/markdown-meaning.test-utils.ts";
import { headlessEditor } from "../codec/markdown-doc.ts";
import { readMarkdown } from "./md-read.ts";

const quote = (text: string) =>
  ({
    children: [{ children: [{ text }], type: "p" }],
    type: "blockquote",
  }) satisfies TElement;

describe("an alert", () => {
  for (const variant of ALERT_VARIANTS) {
    it(`reads \`[!${variant}]\` in either case as the quote's alert`, () => {
      const md = `> [!${variant}]\n> Body.\n`;

      for (const written of [md, `> [!${variant.toLowerCase()}]\n> Body.\n`]) {
        assert.deepStrictEqual(readValue(written), [{ ...quote("Body."), alert: variant }]);
        assert.strictEqual(rewrite(written), md);
      }
    });
  }

  it("reads alike where Obsidian's links are read", () => {
    const md = "> [!NOTE]\n> Body.\n";
    const read = readMarkdown(headlessEditor(), md, { wiki: () => null });
    assert.deepStrictEqual(read, { ok: true, value: readValue(md) });
  });

  it("puts the marker on a line of its own, whatever stood beside it", () => {
    assert.strictEqual(
      rewrite("> [!WARNING] Words on its line.\n"),
      "> [!WARNING]\n> Words on its line.\n",
    );
    assert.strictEqual(
      rewrite("> [!CAUTION]\n>\n> One.\n>\n> Two.\n"),
      "> [!CAUTION]\n> One.\n>\n> Two.\n",
    );
  });

  it("escapes a marker no alert has, so it stays the text it is", () => {
    const value = readValue("> [!NOPE]\n> Body.\n");
    const written = writeValue(value);
    assert.strictEqual(written, "> \\[!NOPE]\\\n> Body.\n");
    assert.strictEqual(meaningOf(readValue(written)), meaningOf(value));
  });

  it("keeps a marker typed into a quote the words it is", () => {
    const written = writeValue([quote("[!NOTE] typed")]);
    assert.strictEqual(written, "> \\[!NOTE] typed\n");
    assert.deepStrictEqual(readValue(written), [quote("[!NOTE] typed")]);
  });

  it("escapes a marker typed outside a quote", () => {
    assert.strictEqual(
      writeValue([{ children: [{ text: "[!NOTE] typed" }], type: "p" }]),
      "\\[!NOTE] typed\n",
    );
  });
});
