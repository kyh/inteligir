import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyPropertyOps, mergeListField, propertyOpSchema } from "./field-ops.ts";
import type { PropertyOp } from "./field-ops.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import type { LibraryItemFields } from "./library-item.ts";
import { noteFixture } from "../test-support/library-items.test-utils.ts";

describe(mergeListField.name, () => {
  it("merges two writers' tags as a set, case folded, so both land", () => {
    assert.deepStrictEqual(mergeListField("tags", ["work", "Read"], ["work"], ["work", "idea"]), [
      "work",
      "Read",
      "idea",
    ]);
    assert.deepStrictEqual(mergeListField("tags", ["work", "read"], ["work", "read"], ["read"]), [
      "read",
    ]);
    assert.deepStrictEqual(mergeListField("tags", ["Idea"], [], ["idea"]), ["Idea"]);
  });

  it("takes a writer's new spelling of a tag where the tag stands", () => {
    assert.deepStrictEqual(mergeListField("tags", ["Foo", "bar"], ["Foo", "bar"], ["bar", "foo"]), [
      "foo",
      "bar",
    ]);
    assert.deepStrictEqual(mergeListField("tags", ["FOO"], ["Foo"], ["foo"]), ["foo"]);
    assert.deepStrictEqual(mergeListField("tags", ["Foo", "foo"], ["Foo", "foo"], ["foo"]), [
      "foo",
    ]);
  });

  it("leaves a spelling the writer did not change, and a tag someone took out", () => {
    assert.deepStrictEqual(mergeListField("tags", ["FOO"], ["Foo"], ["Foo", "bar"]), [
      "FOO",
      "bar",
    ]);
    assert.deepStrictEqual(mergeListField("tags", [], ["Foo"], ["foo"]), []);
  });
});

const applied = (fields: LibraryItemFields, ops: readonly PropertyOp[]) => {
  const outcome = applyPropertyOps(fields, ops);

  if (outcome.kind !== "applied") {
    throw new Error(`ops did not land: ${JSON.stringify(outcome)}`);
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

  it("reads its own value as done, and lands no batch one of whose bases moved", () => {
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
        key: "k".repeat(ITEM_FIELD_CAPS.line + 1),
        op: "property",
        value: 1,
      }),
      false,
    );
  });
});
