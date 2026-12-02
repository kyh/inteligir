import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SNOOZES } from "./snooze-times.ts";

const [later, tomorrow, nextWeek] = SNOOZES;

const at = (date: string) => new Date(date);

describe("the snooze times", () => {
  it("wakes later today three hours on, tomorrow at nine, and next week on Monday at nine", () => {
    const wednesday = at("2026-12-02T14:30:00");

    assert.strictEqual(later.until(wednesday), at("2026-12-02T17:30:00").getTime());
    assert.strictEqual(tomorrow.until(wednesday), at("2026-12-03T09:00:00").getTime());
    assert.strictEqual(nextWeek.until(wednesday), at("2026-12-07T09:00:00").getTime());
  });

  it("takes a Monday's next week to the Monday after", () => {
    assert.strictEqual(
      nextWeek.until(at("2026-12-07T08:00:00")),
      at("2026-12-14T09:00:00").getTime(),
    );
  });

  it("takes a Sunday's next week to the day after", () => {
    assert.strictEqual(
      nextWeek.until(at("2026-12-06T20:00:00")),
      at("2026-12-07T09:00:00").getTime(),
    );
  });
});
