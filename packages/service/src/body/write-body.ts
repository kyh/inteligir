import { sameBody } from "@repo/contract/workspace/derive-file";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";
import type { bodyWriteSchema } from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

import { landFile } from "../workspace/workspace-landing.ts";
import { refuse } from "../workspace/workspace-refusal.ts";
import { readFileRow, readFileWhole } from "../workspace/workspace-rows.ts";
import type { WriteScope } from "../workspace/workspace-store.ts";

type BodyWrite = z.output<typeof bodyWriteSchema>;

export interface BodySave {
  readonly fileId: string;
  readonly baseVersion: number;
  readonly blocks: readonly BodyBlock[];
}

export const writeBody = async (scope: WriteScope, save: BodySave) => {
  const { accountId, tx } = scope;
  const { baseVersion, blocks, fileId } = save;
  const held = await readFileRow(tx, accountId, fileId);

  if (held === null) {
    return refuse({ kind: "not-found" });
  }

  const { bodyVersion, file } = held;

  if (file.fields.deletedAt !== null) {
    return { kind: "deleted" } satisfies BodyWrite;
  }

  if (bodyBytes(blocks) > BODY_MAX_BYTES) {
    return { kind: "full", maxBytes: BODY_MAX_BYTES } satisfies BodyWrite;
  }

  if (bodyVersion !== baseVersion) {
    const whole = await readFileWhole(tx, accountId, fileId);

    return (
      whole !== null && sameBody(whole.blocks, blocks)
        ? { kind: "saved", seq: file.seq, version: bodyVersion }
        : { kind: "stale", version: bodyVersion }
    ) satisfies BodyWrite;
  }

  const landed = await landFile(scope, {
    before: file,
    body: blocks,
    fields: file.fields,
    fileId,
  });

  return { kind: "saved", seq: landed.seq, version: baseVersion + 1 } satisfies BodyWrite;
};
