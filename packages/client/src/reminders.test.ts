import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { reminderKey, reminderTime, remindersBetween } from "./reminders.ts";

const reminder = (at: string) => ({ at, blockId: "b", fileId: "f", text: "Call", title: "Plan" });

describe("reminders", () => {
  it("reads a reminder's time on the device's own clock, and nothing from a malformed one", () => {
    assert.strictEqual(reminderTime("2026-12-20T09:30"), new Date(2026, 11, 20, 9, 30).getTime());
    assert.strictEqual(reminderTime("2026-12-20"), null);
    assert.strictEqual(reminderTime("tomorrow"), null);
  });

  it("answers the reminders due in a window, soonest first, each keyed by its time", () => {
    const from = new Date(2026, 11, 20, 8, 0).getTime();
    const until = new Date(2026, 11, 21, 8, 0).getTime();
    const late = reminder("2026-12-20T18:00");
    const early = reminder("2026-12-20T09:00");
    const between = remindersBetween([late, reminder("2026-12-19T09:00"), early], from, until);

    assert.deepStrictEqual(
      between.map(({ reminder: each }) => each.at),
      ["2026-12-20T09:00", "2026-12-20T18:00"],
    );
    assert.notStrictEqual(reminderKey(late), reminderKey(early));
  });
});
