import assert from "node:assert/strict";
import { it } from "node:test";

import { foldersToMoveTo } from "./move-targets.ts";

const folder = (id: string, parentId: string | null = null) => ({ id, parentId, title: id });

it("offers a file every folder, and a folder none inside itself", () => {
  const folders = [folder("deep", "inner"), folder("inner", "outer"), folder("outer"), folder("b")];

  assert.deepStrictEqual(foldersToMoveTo(folders, "a note"), folders);
  assert.deepStrictEqual(
    foldersToMoveTo(folders, "outer").map(({ id }) => id),
    ["b"],
  );
});
