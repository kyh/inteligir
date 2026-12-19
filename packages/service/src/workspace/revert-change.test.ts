import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { mulberry32, pick } from "@repo/contract/test-support/seeded-random.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nextEntry, revertChangeSets, revertItemChange } from "./revert-change.ts";
import type { BodyEntry, ItemBack, ItemEntry, ItemNow, ItemRevert } from "./revert-change.ts";

const AT = 1_800_000_000_000;

const changeOf = (
  before: WorkspaceItemFields | null,
  after: WorkspaceItemFields,
  body: BodyEntry | null = null,
) => ({ body, fields: nextEntry(null, before, after) }) satisfies ItemEntry;

const nowOf = (fields: WorkspaceItemFields, bodyVersion = 1) =>
  ({
    blocks: null,
    bodyVersion,
    fields,
  }) satisfies ItemBack;

const revert = (entry: ItemEntry, now: ItemBack) => revertItemChange({ at: AT, entry, now });

const setOf = (id: string, entries: readonly (readonly [string, ItemEntry, ItemNow])[]) => ({
  id,
  items: new Map(entries.map(([itemId, entry, now]) => [itemId, { entry, now }])),
});

const backOf = (verdict: ItemRevert) => {
  if (verdict.kind !== "revert") {
    throw new Error(`expected a revert, got ${verdict.kind}`);
  }

  return verdict.back;
};

const fieldsOf = (verdict: ItemRevert) => backOf(verdict).fields;

const blocksOf = (text: string) =>
  [{ block: paragraph(text, text), section: "note" }] satisfies BodyBlock[];

const retitle = (fields: WorkspaceItemFields, title: string) =>
  ({
    ...fields,
    title,
  }) satisfies WorkspaceItemFields;

const EDITED: ItemRevert = { kind: "keep" };

describe(revertItemChange.name, () => {
  it("reverts fields one by one, aliases as a set, and answers an overlap", () => {
    const x = noteFixture({ aliases: ["keep"], title: "Old" });
    const y = { ...x, properties: { rating: 5 }, aliases: ["keep", "added"], title: "New" };
    const now = { ...y, aliases: ["keep", "added", "later"] };
    const reverted = fieldsOf(revert(changeOf(x, y), nowOf(now)));
    assert.strictEqual(reverted.title, "Old");
    assert.deepStrictEqual(reverted.aliases, ["keep", "later"]);
    assert.deepStrictEqual(reverted.properties, {});
    assert.deepStrictEqual(revert(changeOf(x, y), nowOf(retitle(y, "Newer"))), EDITED);
  });

  it("keeps the item whole when what the set took out no longer fits", () => {
    const x = noteFixture({ aliases: ["keep", "gone"] });
    const y = { ...x, aliases: ["keep"] };

    const refilled = Array.from(
      { length: ITEM_FIELD_CAPS.listEntries - 1 },
      (_, index) => `later${String(index)}`,
    );

    const now = { ...y, aliases: ["keep", ...refilled] };
    assert.strictEqual(now.aliases.length, ITEM_FIELD_CAPS.listEntries);
    assert.deepStrictEqual(revert(changeOf(x, y), nowOf(now)), EDITED);
  });

  it("takes an alias's new spelling back", () => {
    const x = noteFixture({ aliases: ["Foo"] });
    const y = { ...x, aliases: ["foo"] };
    assert.deepStrictEqual(fieldsOf(revert(changeOf(x, y), nowOf(y))).aliases, ["Foo"]);
  });

  it("moves an item it made to Deleted unless a person touched it since, in its fields or its note", () => {
    const made = noteFixture({ kind: "link", reading: { at: null, state: "pending" } });
    const change = changeOf(null, made);
    assert.strictEqual(fieldsOf(revert(change, nowOf(made))).deletedAt, AT);
    const retitled = retitle(made, "Mine");
    assert.deepStrictEqual(revert(change, nowOf(retitled)), EDITED);
    const written = changeOf(null, made, { blocksBefore: [], versionAfter: 1, versionBefore: 0 });
    assert.strictEqual(fieldsOf(revert(written, nowOf(made, 1))).deletedAt, AT);
    assert.deepStrictEqual(revert(written, nowOf(made, 2)), EDITED);
    assert.deepStrictEqual(revert(change, nowOf({ ...made, deletedAt: 5 })), { kind: "unchanged" });
    const touched = { body: null, fields: nextEntry(change.fields, retitled, retitled) };
    assert.strictEqual(fieldsOf(revert(touched, nowOf(retitled))).deletedAt, AT);
  });

  it("brings back an item the set deleted", () => {
    const x = noteFixture();
    const y = { ...x, deletedAt: 5 };
    assert.strictEqual(fieldsOf(revert(changeOf(x, y), nowOf(y))).deletedAt, null);
  });

  it("brings a body back to its blocks before the set while it stands where the set left it", () => {
    const x = noteFixture({ title: "Old" });
    const y = retitle(x, "New");
    const body = { blocksBefore: blocksOf("before"), versionAfter: 3, versionBefore: 2 };
    assert.deepStrictEqual(backOf(revert(changeOf(x, y, body), nowOf(y, 3))), {
      blocks: body.blocksBefore,
      bodyVersion: 2,
      fields: x,
    });
    assert.deepStrictEqual(
      backOf(revert(changeOf(x, x, body), nowOf(x, 3))).blocks,
      body.blocksBefore,
    );
    assert.deepStrictEqual(revert(changeOf(x, y, body), nowOf(y, 4)), EDITED);
  });
});

const randomLanding = (rand: () => number, fields: WorkspaceItemFields) => {
  const count = Object.keys(fields.properties).length;

  return {
    ...fields,
    pinnedAt: rand() < 0.2 ? AT : fields.pinnedAt,
    properties:
      rand() < 0.3
        ? { ...fields.properties, [`seen${String(count)}`]: Math.floor(rand() * 9) }
        : fields.properties,
    aliases:
      rand() < 0.4
        ? [...fields.aliases, `${pick(rand, ["x", "y", "z"])}${String(fields.aliases.length)}`]
        : fields.aliases,
    title: rand() < 0.5 ? `T${String(rand())}` : fields.title,
  } satisfies WorkspaceItemFields;
};

describe("undoing a change set", () => {
  it("returns the item exactly as it was when nothing changed since (seeded)", () => {
    const rand = mulberry32(0x0d_0e_51);

    for (let trial = 0; trial < 400; trial += 1) {
      const x = randomLanding(rand, noteFixture());
      const y = randomLanding(rand, x);
      const verdict = revert(changeOf(x, y), nowOf(y));
      assert.deepStrictEqual(verdict.kind === "unchanged" ? y : fieldsOf(verdict), x);
    }
  });
});

describe(revertChangeSets.name, () => {
  const x = noteFixture({ title: "one" });

  it("undoes a conversation newest first, so a set that changed what an older one wrote lands", () => {
    const older = retitle(x, "two");
    const newer = retitle(older, "three");
    const now = { bodyVersion: 1, fields: newer };

    const sets = [
      setOf("newer", [["item", changeOf(older, newer), now]]),
      setOf("older", [["item", changeOf(x, older), now]]),
    ];

    const undone = revertChangeSets({ at: AT, sets });
    assert.deepStrictEqual(undone.kept, []);
    assert.deepStrictEqual(undone.items.get("item")?.fields, x);
    const olderAlone = revertChangeSets({ at: AT, sets: sets.slice(1) });
    assert.deepStrictEqual(olderAlone.kept, [{ itemId: "item", setId: "older" }]);
  });

  describe("an entry someone changed since", () => {
    const made = retitle(x, "two");
    const since = retitle(made, "three");
    const change = changeOf(x, made);
    const KEPT = { itemId: "kept", setId: "set" };

    it("is kept beside one of its set that goes back, and none is once the item is back", () => {
      const partly = revertChangeSets({
        at: AT,
        sets: [
          setOf("set", [
            ["kept", change, { bodyVersion: 1, fields: since }],
            ["back", change, { bodyVersion: 1, fields: made }],
          ]),
        ],
      });

      assert.deepStrictEqual(partly.kept, [KEPT]);
      assert.deepStrictEqual([...partly.items.keys()], ["back"]);

      const alreadyBack = revertChangeSets({
        at: AT,
        sets: [setOf("set", [["kept", change, { bodyVersion: 1, fields: x }]])],
      });

      assert.deepStrictEqual(alreadyBack, { items: new Map(), kept: [] });
    });

    it("is kept beside a newer set that took back the same item", () => {
      const newest = retitle(since, "four");
      const now = { bodyVersion: 1, fields: newest };

      const undone = revertChangeSets({
        at: AT,
        sets: [
          setOf("newer", [["kept", changeOf(since, newest), now]]),
          setOf("set", [["kept", change, now]]),
        ],
      });

      assert.deepStrictEqual(undone.items.get("kept")?.fields, since);
      assert.deepStrictEqual(undone.kept, [KEPT]);
    });
  });

  it("takes a body back across turns only while each began where the older one ended", () => {
    const now = { bodyVersion: 4, fields: x };

    const sets = (between: number) => [
      setOf("newer", [
        [
          "item",
          changeOf(x, x, {
            blocksBefore: blocksOf("two"),
            versionAfter: 4,
            versionBefore: between,
          }),
          now,
        ],
      ]),
      setOf("older", [
        [
          "item",
          changeOf(x, x, { blocksBefore: blocksOf("one"), versionAfter: 2, versionBefore: 1 }),
          now,
        ],
      ]),
    ];

    const chained = revertChangeSets({ at: AT, sets: sets(2) });
    assert.deepStrictEqual(chained.items.get("item"), {
      blocks: blocksOf("one"),
      bodyVersion: 1,
      fields: x,
    });
    const broken = revertChangeSets({ at: AT, sets: sets(3) });
    assert.deepStrictEqual(broken.items.get("item")?.blocks, blocksOf("two"));
    assert.deepStrictEqual(broken.kept, [{ itemId: "item", setId: "older" }]);
  });
});
