import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { mulberry32, pick } from "@repo/contract/test-support/seeded-random.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nextEntry, revertChangeSets, revertFileChange } from "./revert-change.ts";
import type { BodyEntry, FileBack, FileEntry, FileNow, FileRevert } from "./revert-change.ts";

const AT = 1_800_000_000_000;

const changeOf = (
  before: WorkspaceFileFields | null,
  after: WorkspaceFileFields,
  body: BodyEntry | null = null,
) => ({ body, fields: nextEntry(null, before, after) }) satisfies FileEntry;

const nowOf = (fields: WorkspaceFileFields, bodyVersion = 1) =>
  ({
    blocks: null,
    bodyVersion,
    fields,
  }) satisfies FileBack;

const revert = (entry: FileEntry, now: FileBack) => revertFileChange({ at: AT, entry, now });

const setOf = (id: string, entries: readonly (readonly [string, FileEntry, FileNow])[]) => ({
  id,
  files: new Map(entries.map(([fileId, entry, now]) => [fileId, { entry, now }])),
});

const backOf = (verdict: FileRevert) => {
  if (verdict.kind !== "revert") {
    throw new Error(`expected a revert, got ${verdict.kind}`);
  }

  return verdict.back;
};

const fieldsOf = (verdict: FileRevert) => backOf(verdict).fields;

const blocksOf = (text: string) =>
  [{ block: paragraph(text, text), section: "note" }] satisfies BodyBlock[];

const retitle = (fields: WorkspaceFileFields, title: string) =>
  ({
    ...fields,
    title,
  }) satisfies WorkspaceFileFields;

const EDITED: FileRevert = { kind: "keep" };

describe(revertFileChange.name, () => {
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

  it("keeps the file whole when what the set took out no longer fits", () => {
    const x = noteFixture({ aliases: ["keep", "gone"] });
    const y = { ...x, aliases: ["keep"] };

    const refilled = Array.from(
      { length: FILE_FIELD_CAPS.listEntries - 1 },
      (_, index) => `later${String(index)}`,
    );

    const now = { ...y, aliases: ["keep", ...refilled] };
    assert.strictEqual(now.aliases.length, FILE_FIELD_CAPS.listEntries);
    assert.deepStrictEqual(revert(changeOf(x, y), nowOf(now)), EDITED);
  });

  it("takes an alias's new spelling back", () => {
    const x = noteFixture({ aliases: ["Foo"] });
    const y = { ...x, aliases: ["foo"] };
    assert.deepStrictEqual(fieldsOf(revert(changeOf(x, y), nowOf(y))).aliases, ["Foo"]);
  });

  it("moves an file it made to Deleted unless a person touched it since, in its fields or its note", () => {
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

  it("brings back an file the set deleted", () => {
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

const randomLanding = (rand: () => number, fields: WorkspaceFileFields) => {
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
  } satisfies WorkspaceFileFields;
};

describe("undoing a change set", () => {
  it("returns the file exactly as it was when nothing changed since (seeded)", () => {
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
      setOf("newer", [["file", changeOf(older, newer), now]]),
      setOf("older", [["file", changeOf(x, older), now]]),
    ];

    const undone = revertChangeSets({ at: AT, sets });
    assert.deepStrictEqual(undone.kept, []);
    assert.deepStrictEqual(undone.files.get("file")?.fields, x);
    const olderAlone = revertChangeSets({ at: AT, sets: sets.slice(1) });
    assert.deepStrictEqual(olderAlone.kept, [{ fileId: "file", setId: "older" }]);
  });

  describe("an entry someone changed since", () => {
    const made = retitle(x, "two");
    const since = retitle(made, "three");
    const change = changeOf(x, made);
    const KEPT = { fileId: "kept", setId: "set" };

    it("is kept beside one of its set that goes back, and none is once the file is back", () => {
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
      assert.deepStrictEqual([...partly.files.keys()], ["back"]);

      const alreadyBack = revertChangeSets({
        at: AT,
        sets: [setOf("set", [["kept", change, { bodyVersion: 1, fields: x }]])],
      });

      assert.deepStrictEqual(alreadyBack, { files: new Map(), kept: [] });
    });

    it("is kept beside a newer set that took back the same file", () => {
      const newest = retitle(since, "four");
      const now = { bodyVersion: 1, fields: newest };

      const undone = revertChangeSets({
        at: AT,
        sets: [
          setOf("newer", [["kept", changeOf(since, newest), now]]),
          setOf("set", [["kept", change, now]]),
        ],
      });

      assert.deepStrictEqual(undone.files.get("kept")?.fields, since);
      assert.deepStrictEqual(undone.kept, [KEPT]);
    });
  });

  it("takes a body back across turns only while each began where the older one ended", () => {
    const now = { bodyVersion: 4, fields: x };

    const sets = (between: number) => [
      setOf("newer", [
        [
          "file",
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
          "file",
          changeOf(x, x, { blocksBefore: blocksOf("one"), versionAfter: 2, versionBefore: 1 }),
          now,
        ],
      ]),
    ];

    const chained = revertChangeSets({ at: AT, sets: sets(2) });
    assert.deepStrictEqual(chained.files.get("file"), {
      blocks: blocksOf("one"),
      bodyVersion: 1,
      fields: x,
    });
    const broken = revertChangeSets({ at: AT, sets: sets(3) });
    assert.deepStrictEqual(broken.files.get("file")?.blocks, blocksOf("two"));
    assert.deepStrictEqual(broken.kept, [{ fileId: "file", setId: "older" }]);
  });
});
