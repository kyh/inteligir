import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatIsoDate, isIsoDate, parseIsoDate } from "./iso-date.ts";

describe(formatIsoDate.name, () => {
  it("zero-pads iso date components (local time)", () => {
    assert.strictEqual(formatIsoDate(new Date(2026, 0, 5)), "2026-01-05");
    assert.strictEqual(formatIsoDate(new Date(2026, 11, 31)), "2026-12-31");
  });

  it("ignores time-of-day", () => {
    assert.strictEqual(formatIsoDate(new Date(2026, 6, 9, 23, 59, 59)), "2026-07-09");
  });
});

describe(parseIsoDate.name, () => {
  it("reads a real date as local midnight and round-trips it", () => {
    const date = parseIsoDate("2026-02-28");
    assert.strictEqual(date?.getFullYear(), 2026);
    assert.strictEqual(date?.getMonth(), 1);
    assert.strictEqual(date?.getDate(), 28);
    assert.strictEqual(date?.getHours(), 0);
    assert.strictEqual(date === null ? null : formatIsoDate(date), "2026-02-28");
  });

  for (const value of ["2026-02-31", "2026-13-01", "2026-00-10", "2026-04-31", "2025-02-29"]) {
    it(`refuses ${value}, which the Date constructor would roll into another day`, () => {
      assert.strictEqual(parseIsoDate(value), null);
    });
  }

  for (const value of ["", "2026-2-28", "2026-02-28T00:00", " 2026-02-28", "tomorrow"]) {
    it(`refuses ${JSON.stringify(value)}, which is not YYYY-MM-DD`, () => {
      assert.strictEqual(parseIsoDate(value), null);
    });
  }
});

const pad = (n: number, width: number) => String(n).padStart(width, "0");

describe(isIsoDate.name, () => {
  it("admits exactly the days the date chip reads and writes back, across the years that bend the calendar", () => {
    const years = [99, 999, 1000, 1004, 1100, 1200, 1900, 2000, 2023, 2024, 2100, 2400, 9996, 9999];
    const mismatches: string[] = [];

    for (const year of years) {
      for (let month = 0; month <= 13; month += 1) {
        for (let day = 0; day <= 32; day += 1) {
          const value = `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
          const date = parseIsoDate(value);
          const roundTrips = date !== null && formatIsoDate(date) === value;

          if (isIsoDate(value) !== roundTrips) {
            mismatches.push(value);
          }
        }
      }
    }

    assert.deepStrictEqual(mismatches, []);
  });

  for (const [value, expected] of [
    ["2000-02-29", true],
    ["2024-02-29", true],
    ["1900-02-29", false],
    ["2100-02-29", false],
    ["0999-12-31", false],
  ] as const) {
    it(`${value} → ${expected}`, () => {
      assert.strictEqual(isIsoDate(value), expected);
    });
  }
});
