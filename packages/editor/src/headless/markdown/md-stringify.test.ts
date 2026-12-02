import type { TElement } from "platejs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readValue, writeValue } from "@repo/editor/test-support/markdown-meaning.test-utils";

const paragraph = (children: TElement["children"]) => ({ children, type: "p" }) satisfies TElement;

const link = (url: string) => ({ children: [{ text: url }], type: "a", url }) satisfies TElement;

describe("a hard break", () => {
  it("is a backslash, and reads back a break after text, a url and a link alike", () => {
    const rows: [TElement, string][] = [
      [paragraph([{ text: "line\nnext" }]), "line\\\nnext\n"],
      [
        paragraph([{ text: "see " }, link("https://example.com/a"), { text: "\nnext" }]),
        "see <https://example.com/a>\\\nnext\n",
      ],
      [
        paragraph([link("https://example.com/a!"), { text: "\nnext" }]),
        "<https://example.com/a!>\\\nnext\n",
      ],
    ];

    for (const [block, written] of rows) {
      assert.strictEqual(writeValue([block]), written);
      const [read] = readValue(written);
      assert.deepStrictEqual(read?.children.at(-2), { text: "\n" });
      assert.deepStrictEqual(read?.children.at(-1), { text: "next" });
    }
  });

  it("keeps a typed url whole before it, which reads back as its link", () => {
    const written = writeValue([paragraph([{ text: "see https://example.com/a\nnext" }])]);
    assert.deepStrictEqual(readValue(written), [
      paragraph([
        { text: "see " },
        link("https://example.com/a"),
        { text: "\n" },
        { text: "next" },
      ]),
    ]);
  });
});
