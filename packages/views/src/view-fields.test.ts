import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PROPERTY_TYPES, newDef } from "@repo/contract/workspace/properties";
import { blankView } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";

import {
  allFields,
  boardField,
  fieldFromKey,
  fieldKey,
  fieldLabel,
  fieldType,
  groupableFields,
  opsFor,
  ruleOn,
} from "./view-fields.ts";

const DEFS = PROPERTY_TYPES.map((type) => newDef(`My ${type}`, type));

const COMPUTED: View["computed"] = [{ formula: "1", kind: "formula", name: "Score: total" }];

const VIEW = blankView("0190a000-0000-7000-8000-000000000001", { kind: "all" });

describe("a view's fields", () => {
  it("come back from the picker as the field that went in, whatever its name holds", () => {
    const defs = [...DEFS, newDef("field:title", "text")];

    for (const on of allFields(defs, COMPUTED)) {
      assert.deepStrictEqual(fieldFromKey(fieldKey(on), defs, COMPUTED), on);
    }

    assert.strictEqual(fieldFromKey("property:Gone", DEFS), null);
    assert.strictEqual(fieldFromKey("", DEFS), null);
  });

  it("name themselves in the person's words", () => {
    assert.strictEqual(fieldLabel({ field: "saved" }), "Date saved");
    assert.strictEqual(fieldLabel({ property: "Due" }), "Due");
    assert.strictEqual(fieldLabel({ computed: "Score" }), "Score");
  });

  it("group by anything but a title, a relation or files", () => {
    const left = new Set(groupableFields(DEFS, COMPUTED).map(fieldKey));

    assert.deepStrictEqual(
      allFields(DEFS, COMPUTED)
        .map(fieldKey)
        .filter((key) => !left.has(key)),
      ["field:title", "property:My files", "property:My relation"],
    );
  });
});

describe(ruleOn.name, () => {
  it("starts every field on a test it offers", () => {
    for (const on of allFields(DEFS, COMPUTED)) {
      const { op } = ruleOn(on, DEFS);
      assert.ok(
        opsFor(fieldType(on, DEFS)).some((each) => each === op),
        fieldKey(on),
      );
    }
  });

  it("starts on the value its picker shows, so what a person sees is what filters", () => {
    assert.deepStrictEqual(ruleOn({ field: "kind" }, DEFS), {
      on: { field: "kind" },
      op: "is",
      value: "md",
    });
    assert.strictEqual(ruleOn({ property: "My checkbox" }, DEFS).value, true);
    assert.strictEqual(ruleOn({ property: "My date" }, DEFS).value, "today");
    assert.strictEqual(ruleOn({ property: "My select" }, DEFS).value, "");
  });
});

describe(boardField.name, () => {
  it("is what the view groups by, or its first select or status", () => {
    assert.deepStrictEqual(boardField(VIEW, DEFS), { property: "My select" });
    assert.deepStrictEqual(boardField({ ...VIEW, groupBy: { field: "kind" } }, DEFS), {
      field: "kind",
    });
    assert.strictEqual(boardField(VIEW, [newDef("Due", "date")]), null);
  });
});
