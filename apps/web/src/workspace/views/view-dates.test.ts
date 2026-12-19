import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { addDays, daysBetween, movedDate, spanOf } from "./view-dates.ts";

describe("a view's days", () => {
  it("counts and steps days across months and years", () => {
    assert.strictEqual(addDays("2026-12-30", 3), "2027-01-02");
    assert.strictEqual(addDays("2027-03-01", -1), "2027-02-28");
    assert.strictEqual(daysBetween("2026-12-19", "2027-01-05"), 17);
  });

  it("reads a date's span by its name in any case, its start alone when it has no end", () => {
    assert.deepStrictEqual(spanOf({ due: { end: null, start: "2026-12-22" } }, "Due"), {
      end: "2026-12-22",
      moment: null,
      start: "2026-12-22",
    });
    assert.strictEqual(spanOf({ Due: "soon" }, "Due"), null);
  });

  it("moves a date by whole days, keeping its length and its time of day", () => {
    const span = spanOf({ Due: { end: "2026-12-24", start: "2026-12-22" } }, "Due");
    const timed = spanOf({ Due: { end: null, start: "2026-12-22T09:30" } }, "Due");

    assert.deepStrictEqual(span === null ? null : movedDate(span, 10), {
      end: "2027-01-03",
      start: "2027-01-01",
    });
    assert.deepStrictEqual(timed === null ? null : movedDate(timed, -1), {
      end: null,
      start: "2026-12-21T09:30",
    });
  });
});
