import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyPropertyOps, mergeListField, propertyOpSchema } from "./field-ops.ts";
import type { PropertyOp } from "./field-ops.ts";
import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";
import { noteFixture } from "../test-support/workspace-files.test-utils.ts";

describe(mergeListField.name, () => {
  it("merges two writers' aliases as a set, so both land", () => {
    assert.deepStrictEqual(mergeListField(["a", "b"], ["a"], ["a", "c"]), ["a", "b", "c"]);
    assert.deepStrictEqual(mergeListField(["a", "b"], ["a", "b"], ["b"]), ["b"]);
    assert.deepStrictEqual(mergeListField([], ["a"], ["a"]), []);
  });
});

const applied = (fields: WorkspaceFileFields, ops: readonly PropertyOp[]) => {
  const outcome = applyPropertyOps(fields, ops);

  if (outcome.kind !== "applied") {
    throw new Error(`ops did not apply: ${JSON.stringify(outcome)}`);
  }

  return outcome.fields;
};

describe(applyPropertyOps.name, () => {
  it("patches one property by its key, absent standing for no property", () => {
    const rated = applied(noteFixture({ properties: { rating: 3 } }), [
      { base: 3, key: "rating", op: "property", value: 4 },
    ]);

    assert.deepStrictEqual(rated.properties, { rating: 4 });
    const added = applied(rated, [{ key: "due", op: "property", value: "2026-11-01" }]);
    assert.deepStrictEqual(added.properties, { due: "2026-11-01", rating: 4 });
    const removed = applied(added, [{ base: 4, key: "rating", op: "property" }]);
    assert.deepStrictEqual(removed.properties, { due: "2026-11-01" });
  });

  it("keeps a key it changes where it stood, and puts a new one last", () => {
    const held = noteFixture({ properties: { a: 1, b: 2, c: 3 } });
    assert.deepStrictEqual(
      Object.keys(applied(held, [{ base: 1, key: "a", op: "property", value: 9 }]).properties),
      ["a", "b", "c"],
    );
    assert.deepStrictEqual(
      Object.keys(applied(held, [{ key: "d", op: "property", value: 4 }]).properties),
      ["a", "b", "c", "d"],
    );
  });

  it("reads its own value as done, and applies no batch one of whose bases moved", () => {
    const rated = noteFixture({ properties: { rating: 4 } });
    assert.deepStrictEqual(
      applyPropertyOps(rated, [{ base: 3, key: "rating", op: "property", value: 4 }]),
      { changed: false, fields: rated, kind: "applied" },
    );
    assert.deepStrictEqual(
      applyPropertyOps(rated, [
        { key: "due", op: "property", value: 1 },
        { base: 9, key: "rating", op: "property", value: 1 },
      ]),
      { kind: "conflict" },
    );
  });

  it("holds a property's key to a line", () => {
    assert.strictEqual(propertyOpSchema.validate({ key: "", op: "property", value: 1 }), false);
    assert.strictEqual(
      propertyOpSchema.validate({
        key: "k".repeat(FILE_FIELD_CAPS.line + 1),
        op: "property",
        value: 1,
      }),
      false,
    );
  });
});
