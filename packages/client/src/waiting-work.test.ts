import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isWorkWaiting, waitingWorkText } from "./waiting-work.ts";

const NONE = { changes: 0, notes: [], saves: 0 };

const LOST_ONE = "hasn't reached your workspace yet. Signing out discards it.";
const LOST_MORE = "haven't reached your workspace yet. Signing out discards them.";
const KEEP = "To keep the typing, open the note while you're online and let it save.";
const KEEP_EACH = "To keep the typing, open each note while you're online and let it save.";

describe("the work a sign-out would lose", () => {
  it("is nothing when nothing waits", () => {
    assert.strictEqual(isWorkWaiting(NONE), false);
    assert.strictEqual(isWorkWaiting({ ...NONE, notes: ["Plans"] }), true);
    assert.strictEqual(isWorkWaiting({ ...NONE, changes: 1 }), true);
    assert.strictEqual(isWorkWaiting({ ...NONE, saves: 1 }), true);
  });

  for (const [work, said] of [
    [{ ...NONE, saves: 1 }, `1 save ${LOST_ONE}`],
    [{ ...NONE, saves: 3 }, `3 saves ${LOST_MORE}`],
    [{ ...NONE, notes: ["Plans"] }, `Typing in “Plans” ${LOST_ONE} ${KEEP}`],
    [
      { ...NONE, notes: ["Plans", "Trips"] },
      `Typing in “Plans” and “Trips” ${LOST_ONE} ${KEEP_EACH}`,
    ],
    [
      { changes: 1, notes: ["a", "b", "c"], saves: 2 },
      `Typing in 3 notes, 1 change and 2 saves ${LOST_MORE} ${KEEP_EACH}`,
    ],
  ] as const) {
    it(`says ${said}`, () => {
      assert.strictEqual(waitingWorkText(work), said);
    });
  }
});
