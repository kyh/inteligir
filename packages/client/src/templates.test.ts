import assert from "node:assert/strict";
import { it } from "node:test";

import { templatesOf } from "./templates.ts";

it("offers the files in the top-level Templates folder, by title", () => {
  const folders = [
    { id: "t", parentId: null, title: "templates" },
    { id: "n", parentId: "x", title: "Templates" },
  ];

  const targets = [
    { id: "b", parentId: "t", title: "Weekly review" },
    { id: "a", parentId: "t", title: "Meeting" },
    { id: "c", parentId: "n", title: "Nested" },
    { id: "d", parentId: null, title: "Loose" },
  ];

  assert.deepStrictEqual(
    templatesOf({ folders, targets }).map(({ id }) => id),
    ["a", "b"],
  );
  assert.deepStrictEqual(templatesOf({ folders: [], targets }), []);
});
