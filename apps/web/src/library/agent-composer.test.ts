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

    assert.deepStrictEqual(typed, {
      quoted: 0,
      target: { kind: "asking", threadId: THREAD },
      text: "Half a thought",
    });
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

  it("holds a Tidy on a conversation of its own until it is sent, dropped, or one is chosen", () => {
    const tidying = after([{ kind: "chose", threadId: THREAD }, { kind: "tidy" }]);
    assert.deepStrictEqual(tidying.target, { kind: "tidying" });
    assert.strictEqual(composerAfter(tidying, { kind: "tidy" }), tidying);
    assert.strictEqual(composerAfter(tidying, { kind: "chose", threadId: null }), tidying);
    assert.deepStrictEqual(composerAfter(tidying, { kind: "tidyEnded" }), COMPOSER_START);
    assert.deepStrictEqual(composerAfter(tidying, { kind: "chose", threadId: THREAD }).target, {
      kind: "asking",
      threadId: THREAD,
    });
  });

  it("ends no Tidy it does not hold", () => {
    const asking = after([{ kind: "chose", threadId: THREAD }]);
    assert.strictEqual(composerAfter(asking, { kind: "tidyEnded" }), asking);
    assert.strictEqual(composerAfter(COMPOSER_START, { kind: "tidyEnded" }), COMPOSER_START);
  });

  it("quotes a passage the editor asked about under what is typed, once, letting a Tidy go", () => {
    const asked = after([
      { kind: "chose", threadId: THREAD },
      { kind: "typed", text: "Compare these." },
      { kind: "asked", passage: "the passage" },
    ]);

    assert.deepStrictEqual(asked, {
      quoted: 1,
      target: { kind: "asking", threadId: THREAD },
      text: `Compare these.\n\n${QUOTE}`,
    });
    assert.deepStrictEqual(composerAfter(asked, { kind: "asked", passage: "the passage" }), {
      ...asked,
      quoted: 2,
    });
    assert.deepStrictEqual(after([{ kind: "tidy" }, { kind: "asked", passage: "the passage" }]), {
      quoted: 1,
      target: { kind: "asking", threadId: null },
      text: QUOTE,
    });
  });

  it("counts a quoted passage as waiting only until the person types or sends", () => {
    const asked = after([{ kind: "asked", passage: "the passage" }]);
    assert.strictEqual(composerAfter(asked, { kind: "typed", text: `${QUOTE}Why?` }).quoted, 0);
    assert.strictEqual(composerAfter(asked, { kind: "sent", threadId: THREAD }).quoted, 0);
  });

  it("is empty on the conversation a message went to once it is sent, which lets a Tidy go", () => {
    const sent = { quoted: 0, target: { kind: "asking", threadId: THREAD }, text: "" };
    assert.deepStrictEqual(
      after([
        { kind: "typed", text: "File these." },
        { kind: "sent", threadId: THREAD },
      ]),
      sent,
    );
    assert.deepStrictEqual(
      after([
        { kind: "tidy" },
        { kind: "typed", text: "Skip recipes" },
        { kind: "sent", threadId: THREAD },
      ]),
      sent,
    );
  });
});
