import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { workspaceTextSchema } from "@repo/contract/workspace/workspace-nodes";

import { leaf, MARK_KEYS, marksOf, tidyInlines } from "./slate-leaves.ts";

describe("a line of Slate text as the codec holds it", () => {
  it("names every mark the vocabulary's text carries, and nothing else", () => {
    const vocabulary = Object.keys(workspaceTextSchema.shape).filter((key) => key !== "text");
    assert.deepStrictEqual([...MARK_KEYS].toSorted(), vocabulary.toSorted());
  });

  it("reads only the marks a leaf has set", () => {
    assert.deepStrictEqual(marksOf({ bold: true, italic: false, text: "a" }), { bold: true });
  });

  it("joins neighbours with one set of marks, and keeps an empty text only alone", () => {
    const joined = tidyInlines([
      leaf("a", { bold: true }),
      leaf("b", { bold: true }),
      leaf("", {}),
      leaf("c", {}),
    ]);

    assert.deepStrictEqual(joined, [{ bold: true, text: "ab" }, { text: "c" }]);
    assert.deepStrictEqual(tidyInlines([leaf("", {}), leaf("", { bold: true })]), [{ text: "" }]);
  });
});
