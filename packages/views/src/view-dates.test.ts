import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newDef } from "@repo/contract/workspace/properties";
import { blankView } from "@repo/contract/workspace/views";

import {
  addDays,
  barIn,
  byDay,
  dateField,
  daysBetween,
  monthFrom,
  monthGrid,
  movedDate,
  repickedDate,
  spanOf,
} from "./view-dates.ts";

const spanFrom = (start: string, end: string | null = null) => {
  const span = spanOf({ Due: { end, start } }, "Due");

  if (span === null) {
    throw new Error(`${start} is no date`);
  }

  return span;
};

describe("a view's days", () => {
  it("counts and steps days across months, years and clock changes", () => {
    assert.strictEqual(addDays("2026-12-30", 3), "2027-01-02");
    assert.strictEqual(addDays("2027-03-01", -1), "2027-02-28");
    assert.strictEqual(daysBetween("2026-12-19", "2027-01-05"), 17);
    assert.strictEqual(daysBetween("2026-03-07", "2026-03-09"), 2);
    assert.strictEqual(daysBetween("2026-10-31", "2026-11-02"), 2);
  });

  it("turns a month's page from any day in it, the 31st too", () => {
    assert.strictEqual(monthFrom("2026-01-31", 0), "2026-01-01");
    assert.strictEqual(monthFrom("2026-01-31", 1), "2026-02-01");
    assert.strictEqual(monthFrom("2026-01-15", -1), "2025-12-01");
  });

  it("shows a month in six whole weeks, with its first day in the first", () => {
    const grid = monthGrid("2026-12-01");

    assert.strictEqual(grid.length, 42);
    assert.strictEqual(grid[0], "2026-11-29");
    assert.strictEqual(grid.at(-1), "2027-01-09");
    assert.strictEqual(new Set(monthGrid("2026-03-01")).size, 42);
  });
});

describe("the date a view places files by", () => {
  const view = blankView("0190a000-0000-7000-8000-000000000001", { kind: "all" });
  const defs = [newDef("Stage", "select"), newDef("Due", "date"), newDef("Done on", "date")];

  it("is the one it names, or the first there is when that one is gone or no longer a date", () => {
    assert.strictEqual(dateField({ ...view, dateBy: "done ON" }, defs)?.name, "Done on");
    assert.strictEqual(dateField(view, defs)?.name, "Due");
    assert.strictEqual(dateField({ ...view, dateBy: "Stage" }, defs)?.name, "Due");
    assert.strictEqual(dateField(view, []), null);
  });
});

describe("a file's date", () => {
  it("spans its days by its name in any case, its start alone when it has no end", () => {
    assert.partialDeepStrictEqual(spanOf({ due: { end: null, start: "2026-12-22" } }, "Due"), {
      end: "2026-12-22",
      start: "2026-12-22",
    });
    assert.partialDeepStrictEqual(spanFrom("2026-12-22T09:30", "2026-12-20"), {
      end: "2026-12-22",
      start: "2026-12-22",
    });
    assert.strictEqual(spanOf({ Due: "soon" }, "Due"), null);
    assert.strictEqual(spanOf({}, "Due"), null);
  });

  it("moves by whole days, keeping its length and its times of day", () => {
    assert.deepStrictEqual(movedDate(spanFrom("2026-12-22", "2026-12-24"), 10), {
      end: "2027-01-03",
      start: "2027-01-01",
    });
    assert.deepStrictEqual(movedDate(spanFrom("2026-12-22T09:30"), -1), {
      end: null,
      start: "2026-12-21T09:30",
    });
    assert.deepStrictEqual(movedDate(spanFrom("2026-12-22", "2026-12-24T17:00"), 1), {
      end: "2026-12-25T17:00",
      start: "2026-12-23",
    });
  });

  it("keeps its times of day when another day is picked for it", () => {
    const meeting = { end: "2026-12-22T10:30", start: "2026-12-22T09:30" };

    assert.deepStrictEqual(repickedDate(meeting, "2026-12-21", "2026-12-22"), {
      end: "2026-12-22T10:30",
      start: "2026-12-21T09:30",
    });
    assert.deepStrictEqual(repickedDate(meeting, "2026-12-23", "2026-12-22"), {
      end: null,
      start: "2026-12-23T09:30",
    });
    assert.deepStrictEqual(
      repickedDate(
        { end: "2026-12-22T09:00", start: "2026-12-21T17:00" },
        "2026-12-21",
        "2026-12-21",
      ),
      { end: null, start: "2026-12-21T17:00" },
    );
    assert.deepStrictEqual(repickedDate(null, "2026-12-23", ""), {
      end: null,
      start: "2026-12-23",
    });
    assert.deepStrictEqual(repickedDate(null, "2026-12-23", "2026-12-25"), {
      end: "2026-12-25",
      start: "2026-12-23",
    });
  });

  it("lets a date with a time of day end on the same day", () => {
    const call = { end: null, start: "2026-12-21T09:30" };

    assert.deepStrictEqual(repickedDate(call, "2026-12-21", "2026-12-21"), {
      end: "2026-12-21",
      start: "2026-12-21T09:30",
    });
    assert.strictEqual(repickedDate(call, "2026-12-21", "2026-12-20").end, null);
  });
});

describe(byDay.name, () => {
  it("puts a long date on every day shown, however long ago it began", () => {
    const project = { id: "project", span: spanFrom("2026-06-01", "2026-12-03") };
    const call = { id: "call", span: spanFrom("2026-12-02") };
    const past = { id: "past", span: spanFrom("2026-11-01") };
    const days = byDay([project, call, past], "2026-12-01", "2026-12-31");

    assert.deepStrictEqual(
      [...days].map(([day, held]) => [day, held.map(({ id }) => id)]),
      [
        ["2026-12-01", ["project"]],
        ["2026-12-02", ["project", "call"]],
        ["2026-12-03", ["project"]],
      ],
    );
  });
});

const barFor = (start: string, end: string | null) => barIn(spanFrom(start, end), "2026-12-01", 28);

describe(barIn.name, () => {
  it("cuts a bar to the days shown, and draws none for a date outside them", () => {
    assert.deepStrictEqual(barFor("2026-12-03", "2026-12-05"), { from: 2, to: 4 });
    assert.deepStrictEqual(barFor("2026-11-01", "2027-02-01"), { from: 0, to: 27 });
    assert.deepStrictEqual(barFor("2026-12-28", null), { from: 27, to: 27 });
    assert.strictEqual(barFor("2026-12-29", null), null);
    assert.strictEqual(barFor("2026-11-30", null), null);
  });
});
