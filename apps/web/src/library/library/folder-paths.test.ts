import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { folderPaths } from "./folder-paths.ts";

const folder = (id: string, title: string, parentId: string | null) => ({
  id,
  kind: "folder" as const,
  parentId,
  title,
});

describe("the folder rows", () => {
  it("lists a parent before its children, siblings by title, each with its path", () => {
    const rows = folderPaths([
      folder("p", "Papers", "r"),
      folder("w", "Work", null),
      folder("r", "Reading", null),
      folder("b", "Books", "r"),
    ]);

    assert.deepStrictEqual(
      rows.map((row) => [row.label, row.depth]),
      [
        ["Reading", 0],
        ["Reading / Books", 1],
        ["Reading / Papers", 1],
        ["Work", 0],
      ],
    );
  });

  it("orders titles case aside, and folders before lists", () => {
    assert.deepStrictEqual(
      folderPaths([
        { ...folder("l", "Alpha", null), kind: "list" },
        folder("a", "apple", null),
        folder("b", "Banana", null),
      ]).map((row) => row.label),
      ["apple", "Banana", "Alpha"],
    );
  });

  it("shows a folder whose parent is not listed at the top", () => {
    assert.deepStrictEqual(
      folderPaths([folder("x", "Lost", "gone")]).map((row) => row.label),
      ["Lost"],
    );
  });
});
