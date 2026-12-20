import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { COMPOSER_START, composerAfter } from "./agent-composer.ts";
import type { ComposerEvent, ComposerState } from "./agent-composer.ts";

const THREAD = "0199a4c2-0000-7000-8000-00000000000a";
const QUOTE = "> the passage\n\n";

const after = (events: readonly ComposerEvent[], from: ComposerState = COMPOSER_START) => {
  let state = from;

  for (const event of events) {
    state = composerAfter(state, event);
  }

  return state;
};

describe("the agent's composer", () => {
  it("sends to the conversation chosen, or to a new one, keeping what is typed", () => {
    const typed = after([
      { kind: "typed", text: "Half a thought" },
      { kind: "chose", threadId: THREAD },
    ]);

    assert.deepStrictEqual(typed, { quoted: 0, text: "Half a thought", threadId: THREAD });
    assert.deepStrictEqual(
      after([
        { kind: "chose", threadId: THREAD },
        { kind: "chose", threadId: null },
      ]),
      COMPOSER_START,
    );
    assert.strictEqual(
      composerAfter(COMPOSER_START, { kind: "chose", threadId: null }),
      COMPOSER_START,
    );
    assert.strictEqual(composerAfter(typed, { kind: "chose", threadId: THREAD }), typed);
  });

  it("quotes a passage the editor asked about under what is typed, once", () => {
    const asked = after([
      { kind: "chose", threadId: THREAD },
      { kind: "typed", text: "Compare these." },
      { kind: "asked", passage: "the passage" },
    ]);

    assert.deepStrictEqual(asked, {
      quoted: 1,
      text: `Compare these.\n\n${QUOTE}`,
      threadId: THREAD,
    });
    assert.deepStrictEqual(composerAfter(asked, { kind: "asked", passage: "the passage" }), {
      ...asked,
      quoted: 2,
    });
  });

  it("counts a quoted passage as waiting only until the person types or sends", () => {
    const asked = after([{ kind: "asked", passage: "the passage" }]);
    assert.strictEqual(composerAfter(asked, { kind: "typed", text: `${QUOTE}Why?` }).quoted, 0);
    assert.strictEqual(composerAfter(asked, { kind: "sent", threadId: THREAD }).quoted, 0);
  });

  it("is empty on the conversation a message went to once it is sent", () => {
    assert.deepStrictEqual(
      after([
        { kind: "typed", text: "File these." },
        { kind: "sent", threadId: THREAD },
      ]),
      { quoted: 0, text: "", threadId: THREAD },
    );
  });
});
