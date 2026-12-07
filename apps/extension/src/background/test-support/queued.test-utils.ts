import assert from "node:assert/strict";

import { queuedSaves } from "#/background/save-queue.ts";

/** The queue holds exactly these saves, in order, each matching the fields it names. */
export const assertQueued = async (...saves: readonly object[]) => {
  const queued = await queuedSaves();
  assert.strictEqual(queued.length, saves.length);
  assert.partialDeepStrictEqual(queued, saves);
};
