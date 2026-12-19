import { blankItemFields, importedFields } from "@repo/contract/workspace/item-makes";
import { paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createBatcher, importProgress } from "./import-landing.ts";
import type { ImportCell, ImportedItem } from "./import-landing.ts";

const keepingCell = () => {
  const batches: ImportedItem[][] = [];

  const cell: ImportCell = {
    keep: async () => await Promise.resolve(null),
    land: async (items) => {
      batches.push([...items]);

      return await Promise.resolve({ added: items.length, alreadySaved: 0, unreadable: 0 });
    },
    named: async () => await Promise.resolve({ named: [], originals: [] }),
    settle: async () => await Promise.resolve([]),
  };

  return { batches, cell };
};

const noteOf = (id: string, blocks: number, text: string) =>
  ({
    blocks: Array.from({ length: blocks }, (_, at) => ({
      block: paragraph(`${id}-${String(at)}`, text),
      section: "note" as const,
    })),
    cover: null,
    fields: importedFields({ ...blankItemFields(1_700_000_000_000), title: id }),
    folder: null,
    id: `0190a000-0000-7000-8000-${id.padStart(12, "0")}`,
    kind: "new",
  }) satisfies ImportedItem;

describe(createBatcher.name, () => {
  it("counts an item past what a body holds unreadable, and sends none of it", async () => {
    const { batches, cell } = keepingCell();
    const { counts, progress } = importProgress(() => {});
    const batcher = createBatcher(cell, progress);
    await batcher.add(noteOf("1", 5, "語".repeat(150_000)));
    await batcher.add(noteOf("2", 1, "Short."));
    await batcher.flush();
    assert.partialDeepStrictEqual(counts(), { added: 1, unreadable: 1 });
    assert.deepStrictEqual(
      batches.map((batch) => batch.map((item) => item.id)),
      [["0190a000-0000-7000-8000-000000000002"]],
    );
  });

  it("sends a batch before its UTF-8 bytes pass 4 MiB", async () => {
    const { batches, cell } = keepingCell();
    const batcher = createBatcher(cell, importProgress(() => {}).progress);

    for (let at = 1; at <= 5; at += 1) {
      await batcher.add(noteOf(String(at), 2, "語".repeat(160_000)));
    }

    await batcher.flush();
    assert.deepStrictEqual(
      batches.map((batch) => batch.length),
      [4, 1],
    );
  });
});
