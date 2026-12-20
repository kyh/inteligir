import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fakePageWorkspace } from "../test-support/fake-page-workspace.test-utils.ts";
import { undoToEnd } from "./undo-queue.ts";

const THREAD = "0199a4c2-0000-7000-8000-00000000000a";

const NOTHING_LEFT = { kept: [], next: null, refused: [], reverted: [] };

describe(undoToEnd.name, () => {
  it("asks on from where each call left a long conversation, and answers the whole once", async () => {
    let asked = 0;

    const { calls, workspace } = fakePageWorkspace({
      answer: () => {
        asked += 1;

        return asked === 1
          ? { ...NOTHING_LEFT, kept: ["k1"], next: 2, reverted: ["i1"] }
          : { ...NOTHING_LEFT, refused: ["r2"], reverted: ["i2"] };
      },
    });

    assert.deepStrictEqual(await undoToEnd(workspace.wire.client, { threadId: THREAD }), {
      kept: ["k1"],
      next: null,
      refused: ["r2"],
      reverted: ["i1", "i2"],
    });
    assert.deepStrictEqual(calls, [
      { input: { threadId: THREAD }, path: "workspace.agent.undo" },
      { input: { before: 2, threadId: THREAD }, path: "workspace.agent.undo" },
    ]);
  });

  it("asks once of a conversation the first call ends", async () => {
    const { calls, workspace } = fakePageWorkspace({ answer: () => NOTHING_LEFT });

    assert.deepStrictEqual(
      await undoToEnd(workspace.wire.client, { threadId: THREAD, turn: 3 }),
      NOTHING_LEFT,
    );
    assert.strictEqual(calls.length, 1);
  });
});
