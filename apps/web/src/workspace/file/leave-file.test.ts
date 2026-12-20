import { HOLDS_ANSWER_MS } from "@repo/client/note-bodies";
import { deferred } from "@repo/contract/deferred";
import type { ConfirmOptions } from "@repo/ui/lib/confirm";
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { leaveFile } from "./leave-file.ts";

const noteThat = (holds: boolean) => ({ holds: async () => await Promise.resolve(holds) });

const STAYS = async () => await Promise.resolve(false);

const asking = (answer: boolean) => {
  const asked: ConfirmOptions[] = [];
  const held = { answer };

  const ask = async (options: ConfirmOptions) => {
    asked.push(options);

    return await Promise.resolve(held.answer);
  };

  return { ask, asked, held };
};

describe("leaving the open file", () => {
  it("goes, asking nothing, once the note holds every edit, and with no file open", async () => {
    const ask = mock.fn<(options: ConfirmOptions) => Promise<boolean>>();
    assert.strictEqual(await leaveFile(noteThat(true), ask), true);
    assert.strictEqual(await leaveFile(null, ask), true);
    assert.strictEqual(ask.mock.callCount(), 0);
  });

  it("asks before giving up an edit the note lacks, and stays unless told to go", async () => {
    const note = noteThat(false);
    const { ask, asked, held } = asking(false);
    assert.strictEqual(await leaveFile(note, ask), false);
    assert.partialDeepStrictEqual(asked[0], {
      cancelLabel: "Stay",
      confirmLabel: "Leave",
      title: "Leave before it saves?",
    });
    held.answer = true;
    assert.strictEqual(await leaveFile(note, ask), true);
    assert.strictEqual(await leaveFile(note, STAYS), false);
  });

  describe("over a save that never answers", () => {
    afterEach(() => {
      mock.timers.reset();
    });

    it("asks as for an edit the note couldn't save once the wait runs out, and not before", async () => {
      mock.timers.enable();
      const stalled = { holds: async () => await deferred<boolean>().promise };
      const { ask, asked } = asking(true);

      const leaving = leaveFile(stalled, ask);
      await advanceTimers(HOLDS_ANSWER_MS - 1);
      assert.deepStrictEqual(asked, []);
      await advanceTimers(1);

      assert.strictEqual(await leaving, true);
      assert.partialDeepStrictEqual(asked[0], { title: "Leave before it saves?" });
    });
  });
});
