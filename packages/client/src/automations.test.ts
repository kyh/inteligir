import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { automationSentence } from "./automations.ts";

const TASKS = "0190a000-0000-7000-8000-000000000001";
const ARCHIVE = "0190a000-0000-7000-8000-000000000002";

const titles = new Map([
  [TASKS, "Tasks"],
  [ARCHIVE, "Archive"],
]);

const titleOf = (id: string) => titles.get(id) ?? "a folder";

describe("an automation's sentence", () => {
  it("says the trigger, the folder and each step", () => {
    assert.strictEqual(
      automationSentence(
        {
          folderId: TASKS,
          id: "0190a000-0000-7000-8000-000000000003",
          moveTo: ARCHIVE,
          name: "File done",
          paused: false,
          set: [{ property: "Reviewed", value: true }, { property: "Due" }],
          when: { is: "Done", property: "Status" },
        },
        titleOf,
      ),
      "When Status becomes “Done” in Tasks, set Reviewed to checked and clear Due and move it to Archive.",
    );
  });

  it("reads any change without a folder", () => {
    assert.strictEqual(
      automationSentence(
        {
          folderId: null,
          id: "0190a000-0000-7000-8000-000000000003",
          moveTo: null,
          name: "Stamp",
          paused: false,
          set: [{ property: "Touched", value: 1 }],
          when: { property: "Status" },
        },
        titleOf,
      ),
      "When Status changes, set Touched to 1.",
    );
  });
});
