import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dateText } from "./date-text.ts";

// The formats space a range with thin and narrow spaces.
const shown = (start: string, end: string | null) =>
  dateText({ end, start })?.replaceAll(/\s/gu, " ");

describe(dateText.name, () => {
  it("says a day alone, and what a range's ends share once", () => {
    assert.strictEqual(shown("2026-12-22", null), "Dec 22, 2026");
    assert.strictEqual(shown("2026-12-22", "2026-12-24"), "Dec 22 – 24, 2026");
    assert.strictEqual(shown("2026-12-30", "2027-01-02"), "Dec 30, 2026 – Jan 2, 2027");
    assert.strictEqual(
      shown("2026-12-22T09:30", "2026-12-22T11:00"),
      "Dec 22, 2026, 9:30 – 11:00 AM",
    );
  });

  it("says both ends when only one has a time, or one is no day", () => {
    assert.strictEqual(
      shown("2026-12-22T09:30", "2026-12-24"),
      "Dec 22, 2026, 9:30 AM – Dec 24, 2026",
    );
    assert.strictEqual(shown("2026-12-22", "2026-13-40"), "Dec 22, 2026 – 2026-13-40");
  });

  it("has no words for a value that isn't a date", () => {
    assert.strictEqual(dateText("soon"), null);
    assert.strictEqual(dateText(undefined), null);
  });
});
