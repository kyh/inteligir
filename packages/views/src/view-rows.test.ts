import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ListedFile } from "@repo/client/workspace-queries";
import { madeNoteRow } from "@repo/contract/workspace/file-makes";
import { newDef, withOptionsOf } from "@repo/contract/workspace/properties";
import { blankView } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";

import { sameField, viewRowsOf } from "./view-rows.ts";

const STAGE = withOptionsOf(newDef("Stage", "select"), ["Idea", "Doing"]);
const DEFS = [newDef("Due", "date"), STAGE, newDef("Points", "number")];

const TODAY = "2026-12-22";

const viewOf = (extra: Partial<View>) =>
  ({
    ...blankView("0190a000-0000-7000-8000-000000000001", { kind: "all" }),
    ...extra,
  }) satisfies View;

const fileOf = (
  title: string,
  properties: ListedFile["fields"]["properties"] = {},
  kind: ListedFile["fields"]["kind"] = "md",
) => {
  const row = madeNoteRow({ blocks: [], id: title, parentId: null, savedAt: 0, title });

  return { ...row, fields: { ...row.fields, kind, properties } } satisfies ListedFile;
};

const rowsOf = (extra: Partial<View>, files: readonly ListedFile[], related = files) =>
  viewRowsOf({ defs: DEFS, files, related, today: TODAY, truncated: false, view: viewOf(extra) });

const grouped = (rows: ReturnType<typeof rowsOf>) =>
  rows.groups.map((group) => [group.label, group.rows.map(({ title }) => title)]);

describe(viewRowsOf.name, () => {
  const idea = fileOf("Idea", { Stage: "Idea" });
  const doing = fileOf("Doing", { Points: 3, stage: "Doing" });

  it("groups a board by its first select, and a calendar by nothing, whatever it says", () => {
    assert.deepStrictEqual(grouped(rowsOf({ layout: "board" }, [doing, idea])), [
      ["Idea", ["Idea"]],
      ["Doing", ["Doing"]],
      ["No Stage", []],
    ]);
    assert.strictEqual(
      rowsOf({ groupBy: { property: "Stage" }, layout: "calendar" }, [doing, idea]).groups.length,
      1,
    );
    assert.strictEqual(rowsOf({ layout: "table" }, [doing, idea]).groups.length, 1);
  });

  it("charts files by kind when nothing else groups them, under the names people see", () => {
    const rows = viewRowsOf({
      defs: [],
      files: [idea, fileOf("Page", {}, "url"), fileOf("Paper", {}, "pdf")],
      related: [],
      today: TODAY,
      truncated: false,
      view: viewOf({ layout: "chart" }),
    });

    assert.deepStrictEqual(grouped(rows), [
      ["Link", ["Page"]],
      ["Note", ["Idea"]],
      ["PDF", ["Paper"]],
    ]);
  });

  it("shows the columns it names, or every property its files hold, in the workspace's order", () => {
    assert.deepStrictEqual(rowsOf({}, [doing, idea]).fields, [
      { property: "Stage" },
      { property: "Points" },
    ]);
    assert.deepStrictEqual(rowsOf({ columns: [{ property: "Due" }] }, [doing]).fields, [
      { property: "Due" },
    ]);
    assert.deepStrictEqual(rowsOf({ columns: [] }, [doing]).fields, []);
  });

  it("answers what each file's formulas come to, and the titles relations need", () => {
    const rows = rowsOf(
      { computed: [{ formula: `prop("Points") * 2`, kind: "formula", name: "Double" }] },
      [doing],
      [idea],
    );

    assert.deepStrictEqual(rows.computed.get("Doing"), { Double: 6 });
    assert.deepStrictEqual([...rows.titles.values()], ["Idea", "Doing"]);
  });
});

describe("the files a view keeps", () => {
  it("count once each, though a multi-select puts one in two groups", () => {
    const rows = viewRowsOf({
      defs: [withOptionsOf(newDef("Tags", "multi_select"), ["Art", "Film"])],
      files: [fileOf("Poster", { Tags: ["Art", "Film"] }), fileOf("Loose")],
      related: [],
      today: TODAY,
      truncated: false,
      view: viewOf({ groupBy: { property: "Tags" } }),
    });

    assert.strictEqual(rows.kept, 2);
    assert.deepStrictEqual(grouped(rows), [
      ["Art", ["Poster"]],
      ["Film", ["Poster"]],
      ["No Tags", ["Loose"]],
    ]);
  });
});

describe(sameField.name, () => {
  it("knows a field by its name in any case, and its own kind of field", () => {
    assert.ok(sameField({ property: "Due" }, { property: "due" }));
    assert.ok(!sameField({ property: "title" }, { field: "title" }));
    assert.ok(!sameField(null, null));
  });
});
