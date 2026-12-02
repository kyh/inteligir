import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { noteFixture } from "@repo/contract/test-support/library-items.test-utils";
import { mulberry32, pick } from "@repo/contract/test-support/seeded-random.test-utils";
import { applyInverse, composeInverse, inverseOpSchema, SCALAR_FIELDS } from "./inverse-ops.ts";
import type { InverseOp } from "./inverse-ops.ts";

const applied = (fields: LibraryItemFields, ops: readonly InverseOp[]) => {
  const outcome = applyInverse(fields, ops);

  if (outcome.kind !== "applied") {
    throw new Error(`ops did not land: ${JSON.stringify(outcome)}`);
  }

  return outcome.fields;
};

describe(applyInverse.name, () => {
  it("lands a field over its base, reads its own value as done, and conflicts otherwise", () => {
    const renamed = applied(noteFixture(), [
      { base: "A note", field: "title", op: "set", value: "B" },
    ]);

    assert.strictEqual(renamed.title, "B");
    assert.deepStrictEqual(
      applyInverse(renamed, [{ base: "A note", field: "title", op: "set", value: "B" }]),
      { changed: false, fields: renamed, kind: "applied" },
    );
    assert.deepStrictEqual(
      applyInverse(renamed, [{ base: "A note", field: "title", op: "set", value: "C" }]),
      { kind: "conflict" },
    );
  });

  it("merges a list as a set, so what someone added since stays", () => {
    const tagged = applied(noteFixture({ tags: ["later"] }), [
      { base: [], op: "tags", value: ["mine"] },
    ]);

    assert.deepStrictEqual(tagged.tags, ["later", "mine"]);
    assert.partialDeepStrictEqual(
      applyInverse(noteFixture({ tags: ["Foo"] }), [{ base: ["Foo"], op: "tags", value: ["foo"] }]),
      { changed: true, kind: "applied" },
    );
  });

  it("meets a reading by its value, however equal a copy of its base reads", () => {
    const waiting = { at: 1, state: "pending" } as const;
    const read = { at: 2, state: "read" } as const;
    const link = noteFixture({ kind: "link", reading: { ...read } });

    const back: readonly InverseOp[] = [
      { base: { ...read }, field: "reading", op: "set", value: waiting },
    ];

    assert.deepStrictEqual(applied(link, back).reading, waiting);
    assert.partialDeepStrictEqual(applyInverse({ ...link, reading: { ...waiting } }, back), {
      changed: false,
      kind: "applied",
    });
    const failed = { at: 3, error: "Timed out.", state: "failed" } as const;
    assert.deepStrictEqual(applyInverse({ ...link, reading: failed }, back), { kind: "conflict" });
    assert.deepStrictEqual(composeInverse([], link, { ...link, reading: { ...read } }), []);
  });
});

describe("an op of the way back", () => {
  it("has a set op for every field that is not a list", () => {
    const fields = noteFixture();
    assert.strictEqual(SCALAR_FIELDS.length, Object.keys(fields).length - 3);

    for (const field of SCALAR_FIELDS) {
      const value = fields[field];
      assert.strictEqual(
        inverseOpSchema.safeParse({ base: value, field, op: "set", value }).success,
        true,
        field,
      );
    }
  });

  it("holds each field's op to that field's own type", () => {
    assert.strictEqual(
      inverseOpSchema.array().validate([
        { base: null, field: "pinnedAt", op: "set", value: 1 },
        { base: [], op: "tags", value: ["work"] },
      ]),
      true,
    );
    assert.strictEqual(
      inverseOpSchema.validate({ base: null, field: "pinnedAt", op: "set", value: "soon" }),
      false,
    );
    assert.strictEqual(
      inverseOpSchema.validate({ base: [], op: "tags", value: ["not a tag"] }),
      false,
    );
  });
});

const land = (
  inverse: readonly InverseOp[],
  fields: LibraryItemFields,
  change: Partial<LibraryItemFields>,
) => {
  const after = { ...fields, ...change };

  return { after, inverse: composeInverse(inverse, fields, after) };
};

const randomLanding = (rand: () => number, fields: LibraryItemFields) => {
  const change: Partial<LibraryItemFields> = {};

  if (rand() < 0.5) {
    change.title = `T${String(rand())}`;
  }

  if (rand() < 0.4) {
    change.tags = [...fields.tags, `${pick(rand, ["x", "y", "z"])}${String(fields.tags.length)}`];
  }

  if (rand() < 0.3) {
    const key = pick(rand, ["a", "b"]);
    const others = Object.entries(fields.properties).filter(([name]) => name !== key);
    change.properties = Object.fromEntries(
      rand() < 0.3 ? others : [...others, [key, Math.floor(rand() * 9)]],
    );
  }

  if (rand() < 0.2) {
    change.pinnedAt = fields.pinnedAt === null ? 1 : null;
  }

  return change;
};

describe(composeInverse.name, () => {
  it("takes several landings back to the fields before the first, one op a slot", () => {
    const x = noteFixture({ tags: ["keep"] });
    const one = land([], x, { tags: ["keep", "one"], title: "B" });

    const two = land(one.inverse, one.after, {
      properties: { rating: 5 },
      tags: ["keep", "two"],
      title: "C",
    });

    assert.strictEqual(two.inverse.length, 3);
    assert.deepStrictEqual(applied(two.after, two.inverse), x);
  });

  it("drops a slot a later landing put back as it was", () => {
    const one = land([], noteFixture(), { pinnedAt: 1 });
    assert.deepStrictEqual(land(one.inverse, one.after, { pinnedAt: null }).inverse, []);
  });

  it("never takes back an edit someone made between two landings", () => {
    const one = land([], noteFixture({ tags: ["keep"] }), {
      tags: ["keep", "first"],
      title: "The writer's",
    });

    const between: LibraryItemFields = {
      ...one.after,
      pinnedAt: 1,
      tags: ["keep", "first", "theirs"],
      title: "Someone's",
    };

    const two = land(one.inverse, between, {
      tags: ["keep", "first", "theirs", "second"],
      title: "The writer's again",
    });

    assert.deepStrictEqual(applied(two.after, two.inverse), {
      ...between,
      tags: ["keep", "theirs"],
    });
  });

  it("meets a slot someone changed after the last landing that wrote it", () => {
    const one = land([], noteFixture(), { title: "The writer's" });
    const two = land(one.inverse, one.after, { description: "The writer's" });
    const since = { ...two.after, title: "Someone's" };
    assert.deepStrictEqual(applyInverse(since, two.inverse), { kind: "conflict" });
  });

  it("takes a tag's new spelling back across landings", () => {
    const one = land([], noteFixture({ tags: ["Foo"] }), { tags: ["foo"] });
    const two = land(one.inverse, one.after, { tags: ["foo", "bar"] });
    assert.deepStrictEqual(applied(two.after, two.inverse).tags, ["Foo"]);
  });

  it("takes any run of one writer's landings back to where it began (seeded)", () => {
    const rand = mulberry32(0x0c_0e_05);

    for (let trial = 0; trial < 300; trial += 1) {
      const start = { ...noteFixture(), ...randomLanding(rand, noteFixture()) };
      let { after, inverse } = land([], start, randomLanding(rand, start));

      for (let step = 0; step < 3; step += 1) {
        ({ after, inverse } = land(inverse, after, randomLanding(rand, after)));
      }

      assert.deepStrictEqual(applied(after, inverse), start);
    }
  });
});
