import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { exportSentence } from "./export-sentence.ts";

const NONE = { filesMissing: 0, items: 0, propertiesLeftOut: 0 };

describe("what an export says", () => {
  it("counts what it wrote as it runs, and what it left out once it is done", () => {
    assert.strictEqual(exportSentence({ kind: "listing" }), "Reading the workspace…");
    assert.strictEqual(
      exportSentence({ kind: "writing", total: 1200, written: 40 }),
      "Wrote 40 of 1,200…",
    );
    assert.strictEqual(
      exportSentence({ counts: { ...NONE, items: 1 }, kind: "done" }),
      "Wrote 1 item.",
    );
    assert.strictEqual(
      exportSentence({
        counts: { filesMissing: 1, items: 1200, propertiesLeftOut: 2 },
        kind: "done",
      }),
      "Wrote 1,200 items, 2 properties left out, 1 file couldn't be read.",
    );
  });

  it("says why it stopped", () => {
    assert.strictEqual(
      exportSentence({ kind: "failed", message: "Your workspace can't be reached." }),
      "Your workspace can't be reached.",
    );
    assert.strictEqual(
      exportSentence({ kind: "stopped", written: 3 }),
      "Stopped after writing 3 items, before the zip was finished.",
    );
  });
});
