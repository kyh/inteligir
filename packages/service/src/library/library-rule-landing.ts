import type { ItemKind } from "@repo/contract/items/item-kind";
import { folderTags, ruledFields } from "@repo/contract/library/library-rules";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { item } from "@repo/db/library-schema";
import { and, eq, inArray } from "drizzle-orm";

import type { WriteScope } from "./library-store.ts";
import { savedViews } from "./saved-views.ts";

const PARENT_KINDS = ["folder", "list", "note"] as const satisfies readonly ItemKind[];

interface RuleLanding {
  readonly fields: (
    fields: LibraryItemFields,
    before: LibraryItemFields | null,
  ) => LibraryItemFields;
  readonly tagsUnder: (parentId: string) => readonly string[];
}

export const ruleLanding = async (scope: WriteScope) => {
  const { rules } = await savedViews(scope.tx, scope.accountId);

  if (rules.length === 0) {
    return null;
  }

  const rows = await scope.tx
    .select({ deletedAt: item.deletedAt, id: item.id, kind: item.kind, parentId: item.parentId })
    .from(item)
    .where(and(eq(item.accountId, scope.accountId), inArray(item.kind, [...PARENT_KINDS])));

  const held = new Map(rows.map((row) => [row.id, row]));
  const reader = { item: (id: string) => held.get(id) ?? null };

  return {
    fields: (fields, before) => ruledFields(fields, before, rules, reader),
    tagsUnder: (parentId) => folderTags(rules, reader, parentId),
  } satisfies RuleLanding;
};
