import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importSentence } from "./import-sentence.ts";

const NONE = { added: 0, alreadySaved: 0, unreadable: 0 };

describe("what an import says", () => {
  it("counts what it added as it runs, and what it met once it is done", () => {
    assert.strictEqual(
      importSentence({ kind: "reading", source: "raindrop" }),
      "Reading the file…",
    );
    assert.strictEqual(
      importSentence({ kept: 12, kind: "keeping", source: "markdown", total: 1500 }),
      "Uploaded 12 of 1,500 files…",
    );
    assert.strictEqual(
      importSentence({
        counts: { ...NONE, added: 40 },
        kind: "landing",
        source: "raindrop",
        total: 1200,
      }),
      "Added 40 of 1,200…",
    );
    assert.strictEqual(
      importSentence({ counts: { added: 1190, alreadySaved: 8, unreadable: 2 }, kind: "done" }),
      "Added 1,190, 8 already in the workspace, 2 couldn't be read.",
    );
  });

  it("says why it stopped", () => {
    assert.strictEqual(
      importSentence({
        counts: NONE,
        kind: "failed",
        message: "That file isn't a Raindrop export.",
      }),
      "That file isn't a Raindrop export.",
    );
    assert.strictEqual(
      importSentence({ counts: { ...NONE, added: 3 }, kind: "stopped" }),
      "Stopped after adding 3.",
    );
  });
});
