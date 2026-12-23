import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { automationsRenamed, automationsSchema } from "./automations.ts";

describe(automationsRenamed.name, () => {
  const rules = automationsSchema.parse([
    {
      folderId: null,
      id: "0190a000-0000-7000-8000-000000000001",
      moveTo: null,
      name: "Start the work",
      paused: false,
      set: [
        { property: "stage", value: "Doing" },
        { property: "Priority", value: "Doing" },
        { property: "Stage" },
      ],
      when: { is: "Done", property: "STAGE" },
    },
  ]);

  it("carries a rule to a property's new name and its options' new names", () => {
    const [rule] = automationsRenamed(rules, {
      from: "Stage",
      options: [
        { from: "doing", to: "Under way" },
        { from: "Done", to: "Shipped" },
      ],
      to: "Status",
    });

    assert.partialDeepStrictEqual(rule, {
      set: [
        { property: "Status", value: "Under way" },
        { property: "Priority", value: "Doing" },
        { property: "Status" },
      ],
      when: { is: "Shipped", property: "Status" },
    });
  });

  it("leaves a rule about other properties as it was", () => {
    assert.deepStrictEqual(
      automationsRenamed(rules, { from: "Due", options: [], to: "When" }),
      rules,
    );
  });
});
