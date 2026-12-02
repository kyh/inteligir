import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { undoSentence } from "./undo-answer.ts";

describe("what an undo says", () => {
  it("says when a later change was kept where it overlapped", () => {
    assert.strictEqual(undoSentence({ kept: [], refused: [], reverted: ["a"] }), "Undone.");
    assert.match(undoSentence({ kept: ["a"], refused: [], reverted: ["b"] }), /were kept/u);
    assert.match(
      undoSentence({ kept: ["a"], refused: ["b"], reverted: ["c"] }),
      /undo this again/u,
    );
  });

  it("says there was nothing left when the answer took nothing back and kept nothing", () => {
    assert.strictEqual(
      undoSentence({ kept: [], refused: [], reverted: [] }),
      "There's nothing left to undo.",
    );
  });

  it("says nothing was undone when a later change kept all of it", () => {
    const sentence = undoSentence({ kept: ["a"], refused: [], reverted: [] });
    assert.match(sentence, /^Nothing was undone/u);
    assert.match(sentence, /were kept where they overlapped/u);
    assert.match(sentence, /undo this again/u);
  });
});
