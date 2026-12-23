import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fileSummary } from "./file-listing.ts";

describe(fileSummary.name, () => {
  it("names a file by its row, with its saved time as a date", () => {
    assert.deepStrictEqual(
      fileSummary({
        deletedAt: null,
        id: "a",
        kind: "md",
        ownerId: null,
        parentId: "work",
        pinnedAt: 3,
        savedAt: Date.UTC(2026, 0, 2),
        title: "a",
        updatedAt: 0,
        url: "https://example.com/a",
      }),
      {
        id: "a",
        kind: "md",
        parentId: "work",
        pinned: true,
        savedAt: "2026-01-02T00:00:00.000Z",
        title: "a",
        url: "https://example.com/a",
      },
    );
  });
});
