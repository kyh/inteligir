import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { listingView } from "./listing-view.ts";

const COUNTS = {
  audio: 0,
  file: 0,
  folder: 0,
  image: 0,
  link: 0,
  list: 0,
  note: 0,
  pdf: 0,
  video: 0,
};

const rowsOf = (ids: readonly string[]) => ids.map((id) => ({ id }));

describe("the pages a device read of a listing", () => {
  it("is nothing until the first page answers", () => {
    assert.strictEqual(listingView([]), undefined);
  });

  it("lays the pages end to end, a row a later page answers again drawn once", () => {
    const view = listingView([
      { items: rowsOf(["a", "b"]), kindCounts: COUNTS, total: 4 },
      { items: rowsOf(["b", "c"]), kindCounts: { ...COUNTS, note: 3 }, total: 3 },
    ]);

    assert.deepStrictEqual(
      view?.items.map((row) => row.id),
      ["a", "b", "c"],
    );
    assert.strictEqual(view?.total, 3);
    assert.strictEqual(view?.kindCounts.note, 3);
  });
});
