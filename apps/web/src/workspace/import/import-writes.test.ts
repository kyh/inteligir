import { blankFileFields, importedFields } from "@repo/contract/workspace/file-makes";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createBatcher, importProgress } from "./import-writes.ts";
import type { ImportWorkspace, ImportedFile } from "./import-writes.ts";

const keepingWorkspace = () => {
  const batches: ImportedFile[][] = [];

  const workspace: ImportWorkspace = {
    keep: async () => await Promise.resolve(null),
    write: async (files) => {
      batches.push([...files]);

      return await Promise.resolve({ added: files.length, alreadySaved: 0, unreadable: 0 });
    },
    named: async () => await Promise.resolve({ named: [], originals: [] }),
    settle: async () => await Promise.resolve([]),
  };

  return { batches, workspace };
};

const noteOf = (id: string, blocks: number, text: string) =>
  ({
    blocks: Array.from({ length: blocks }, (_, at) => ({
      block: paragraph(`${id}-${String(at)}`, text),
      section: "note" as const,
    })),
    cover: null,
    fields: importedFields({ ...blankFileFields(1_700_000_000_000), title: id }),
    folder: null,
    id: `0190a000-0000-7000-8000-${id.padStart(12, "0")}`,
    kind: "new",
  }) satisfies ImportedFile;

describe(createBatcher.name, () => {
  it("counts a file past what a body holds unreadable, and sends none of it", async () => {
    const { batches, workspace } = keepingWorkspace();
    const { counts, progress } = importProgress(() => {});
    const batcher = createBatcher(workspace, progress);
    await batcher.add(noteOf("1", 5, "語".repeat(150_000)));
    await batcher.add(noteOf("2", 1, "Short."));
    await batcher.flush();
    assert.partialDeepStrictEqual(counts(), { added: 1, unreadable: 1 });
    assert.deepStrictEqual(
      batches.map((batch) => batch.map((file) => file.id)),
      [["0190a000-0000-7000-8000-000000000002"]],
    );
  });

  it("sends a batch before its UTF-8 bytes pass 4 MiB", async () => {
    const { batches, workspace } = keepingWorkspace();
    const batcher = createBatcher(workspace, importProgress(() => {}).progress);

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
