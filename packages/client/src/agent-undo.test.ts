import { createORPCClient, DynamicLink } from "@orpc/client";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { undoneNothing, undoSentence, undoToEnd } from "./agent-undo.ts";

const THREAD = "0199a4c2-0000-7000-8000-00000000000a";

const NOTHING_LEFT = { kept: [], next: null, refused: [], reverted: [] };

const answering = (answers: readonly object[]) => {
  const calls: { readonly input: unknown; readonly path: string }[] = [];

  const client = createORPCClient<V1Client>(
    new DynamicLink((_options, path, input) => ({
      call: async () => {
        calls.push({ input, path: path.join(".") });

        return await Promise.resolve(answers[calls.length - 1]);
      },
    })),
  );

  return { calls, client };
};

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
    assert.strictEqual(undoSentence(NOTHING_LEFT), "There's nothing left to undo.");
    assert.strictEqual(undoneNothing(NOTHING_LEFT), true);
  });

  it("says nothing was undone when a later change kept all of it", () => {
    const answer = { kept: ["a"], refused: [], reverted: [] };
    const sentence = undoSentence(answer);
    assert.match(sentence, /^Nothing was undone/u);
    assert.match(sentence, /were kept where they overlapped/u);
    assert.match(sentence, /undo this again/u);
    assert.strictEqual(undoneNothing(answer), true);
  });
});

describe(undoToEnd.name, () => {
  it("asks on from where each call left a long conversation, and answers the whole once", async () => {
    const { calls, client } = answering([
      { ...NOTHING_LEFT, kept: ["k1"], next: 2, reverted: ["i1"] },
      { ...NOTHING_LEFT, refused: ["r2"], reverted: ["i2"] },
    ]);

    assert.deepStrictEqual(await undoToEnd(client, { threadId: THREAD }), {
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
    const { calls, client } = answering([NOTHING_LEFT]);

    assert.deepStrictEqual(await undoToEnd(client, { threadId: THREAD, turn: 3 }), NOTHING_LEFT);
    assert.strictEqual(calls.length, 1);
  });
});
