import { retaggedFields } from "@repo/contract/library/cell-rules";
import { retaggedBlocks } from "@repo/contract/library/derive-item";
import type { TagMove } from "@repo/contract/knowledge/tag-grammar";
import { sameJson } from "@repo/contract/library/canonical-json";
import { itemTag } from "@repo/db/library-schema";
import { and, eq, or, sql } from "drizzle-orm";
import { z } from "zod";

import { likeLiteral } from "../search/search-sql.ts";
import { landItem } from "./library-landing.ts";
import { readItemWhole } from "./library-rows.ts";
import type { WriteScope } from "./library-store.ts";

export const retaggedSchema = z.object({ items: z.number() });

const familyOf = (move: TagMove) => {
  const key = move.from.toLowerCase();

  return move.to === null
    ? eq(itemTag.tagKey, key)
    : or(
        eq(itemTag.tagKey, key),
        sql`${itemTag.tagKey} like ${`${likeLiteral(key)}/%`} escape '\\'`,
      );
};

export const moveTag = async (scope: WriteScope, move: TagMove) => {
  const { accountId, tx } = scope;

  const held = await tx
    .selectDistinct({ itemId: itemTag.itemId })
    .from(itemTag)
    .where(and(eq(itemTag.accountId, accountId), familyOf(move)));

  let items = 0;

  for (const { itemId } of held) {
    const whole = await readItemWhole(tx, accountId, itemId);

    if (whole === null) {
      continue;
    }

    const fields = retaggedFields(whole.item.fields, move);
    const blocks = retaggedBlocks(whole.blocks, move);

    if (blocks !== null || !sameJson(fields.tags, whole.item.fields.tags)) {
      await landItem(scope, { before: whole.item, body: blocks, fields, itemId });
      items += 1;
    }
  }

  return { items };
};
