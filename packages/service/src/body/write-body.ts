import { sameBody } from "@repo/contract/workspace/derive-item";
import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";
import type { bodyWriteSchema } from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

import { landItem } from "../workspace/workspace-landing.ts";
import { refuse } from "../workspace/workspace-refusal.ts";
import { readItemRow, readItemWhole } from "../workspace/workspace-rows.ts";
import type { WriteScope } from "../workspace/workspace-store.ts";

type BodyWrite = z.output<typeof bodyWriteSchema>;

export interface BodySave {
  readonly itemId: string;
  readonly baseVersion: number;
  readonly blocks: readonly BodyBlock[];
}

export const writeBody = async (scope: WriteScope, save: BodySave) => {
  const { accountId, tx } = scope;
  const { baseVersion, blocks, itemId } = save;
  const held = await readItemRow(tx, accountId, itemId);

  if (held === null) {
    return refuse({ kind: "not-found" });
  }

  const { bodyVersion, item } = held;

  if (item.fields.deletedAt !== null) {
    return { kind: "deleted" } satisfies BodyWrite;
  }

  if (bodyBytes(blocks) > BODY_MAX_BYTES) {
    return { kind: "full", maxBytes: BODY_MAX_BYTES } satisfies BodyWrite;
  }

  if (bodyVersion !== baseVersion) {
    const whole = await readItemWhole(tx, accountId, itemId);

    return (
      whole !== null && sameBody(whole.blocks, blocks)
        ? { kind: "saved", seq: item.seq, version: bodyVersion }
        : { kind: "stale", version: bodyVersion }
    ) satisfies BodyWrite;
  }

  const landed = await landItem(scope, { before: item, body: blocks, fields: item.fields, itemId });

  return { kind: "saved", seq: landed.seq, version: baseVersion + 1 } satisfies BodyWrite;
};
