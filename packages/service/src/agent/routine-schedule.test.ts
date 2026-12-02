import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nextRunAfter } from "./routine-schedule.ts";

const HOUR_MS = 60 * 60 * 1000;
const WEEKDAYS = [1, 2, 3, 4, 5];

describe("a routine's next run", () => {
  it("takes today's slot in the routine's time zone while it is still ahead", () => {
    const after = Date.parse("2026-12-02T07:00:00Z");

    assert.strictEqual(
      nextRunAfter({ days: [0, 1, 2, 3, 4, 5, 6], kind: "daily", time: "09:30" }, "UTC", after),
      Date.parse("2026-12-02T09:30:00Z"),
    );
    assert.strictEqual(
      nextRunAfter(
        { days: [0, 1, 2, 3, 4, 5, 6], kind: "daily", time: "09:30" },
        "America/Los_Angeles",
        after,
      ),
      Date.parse("2026-12-02T17:30:00Z"),
    );
  });

  it("skips to the next day the routine runs on", () => {
    const fridayEvening = Date.parse("2026-12-04T20:00:00Z");

    assert.strictEqual(
      nextRunAfter({ days: WEEKDAYS, kind: "daily", time: "08:00" }, "UTC", fridayEvening),
      Date.parse("2026-12-07T08:00:00Z"),
    );
    assert.strictEqual(
      nextRunAfter(
        { days: [1], kind: "daily", time: "09:00" },
        "UTC",
        Date.parse("2026-12-07T09:00:00Z"),
      ),
      Date.parse("2026-12-14T09:00:00Z"),
    );
  });

  it("keeps the wall-clock time across a change of clocks", () => {
    const beforeSpringForward = Date.parse("2026-03-07T20:00:00Z");

    assert.strictEqual(
      nextRunAfter(
        { days: [0, 1, 2, 3, 4, 5, 6], kind: "daily", time: "09:00" },
        "America/New_York",
        beforeSpringForward,
      ),
      Date.parse("2026-03-08T13:00:00Z"),
    );
  });

  it("runs an hourly routine its hours after, and a routine on saves on no clock", () => {
    const after = Date.parse("2026-12-02T07:00:00Z");

    assert.strictEqual(
      nextRunAfter({ hours: 6, kind: "every" }, "UTC", after),
      after + 6 * HOUR_MS,
    );
    assert.strictEqual(nextRunAfter({ kind: "newSaves" }, "UTC", after), null);
  });
});
