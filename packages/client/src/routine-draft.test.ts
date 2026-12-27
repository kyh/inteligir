import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BLANK_ROUTINE, routineDraftOf, routineReady, whenOf } from "./routine-draft.ts";
import { ROUTINE_PRESETS } from "./routine-presets.ts";

describe("a routine being written", () => {
  it("starts blank and unready, and is ready from every suggestion", () => {
    assert.strictEqual(routineReady(routineDraftOf(BLANK_ROUTINE, "r1")), false);

    for (const preset of ROUTINE_PRESETS) {
      const draft = routineDraftOf(preset, "r1");
      assert.strictEqual(routineReady(draft), true, preset.name);
      assert.deepStrictEqual(whenOf(draft), preset.when);
    }
  });

  it("needs a day to run on, and keeps its days through a switch to hours", () => {
    const draft = { ...routineDraftOf(BLANK_ROUTINE, "r1"), instruction: "Sum up.", name: "Recap" };
    assert.strictEqual(routineReady({ ...draft, days: [] }), false);

    const hourly = { ...draft, kind: "every" as const };
    assert.deepStrictEqual(whenOf(hourly), { hours: 6, kind: "every" });
    assert.deepStrictEqual(whenOf({ ...hourly, kind: "daily" }), BLANK_ROUTINE.when);
  });
});
