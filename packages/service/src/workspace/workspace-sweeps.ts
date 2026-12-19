import type { sweptSchema } from "@repo/contract/workspace/workspace-wire";
import type { sweepVerbSchema } from "@repo/contract/rpc/workspace-contract";
import { item } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";

import { sweepParent } from "./workspace-parents.ts";
import { purgeItems, restoreDeleted } from "./workspace-items.ts";
import { sweptItems } from "./workspace-listing.ts";
import type { WriteScope } from "./workspace-store.ts";
import { anyOf } from "./set-sql.ts";

type SweepVerb = z.infer<typeof sweepVerbSchema>;

export const sweptAnswerSchema = z.object({
  items: z.number(),
  refused: z.array(z.string()),
});

const toDeleted = async (scope: WriteScope, ids: readonly string[]) => {
  if (ids.length === 0) {
    return;
  }

  const { accountId, now, tx } = scope;
  const seq = await scope.seq();
  await tx
    .update(item)
    .set({ deletedAt: now, seq, updatedAt: now })
    .where(and(eq(item.accountId, accountId), anyOf(item.id, ids)));
};

const pinnedAtOf = (pinned: boolean | undefined, now: number) => {
  if (pinned === undefined) {
    return;
  }

  return pinned ? sql`coalesce(${item.pinnedAt}, ${now})` : null;
};

const pinMoves = (pinned: boolean | undefined) => {
  if (pinned === undefined) {
    return;
  }

  return pinned ? isNull(item.pinnedAt) : isNotNull(item.pinnedAt);
};

interface Placing {
  readonly parentId: string | null | undefined;
  readonly pinned: boolean | undefined;
}

const place = async (scope: WriteScope, ids: readonly string[], placing: Placing) => {
  const { accountId, now, tx } = scope;
  const { parentId, pinned } = placing;

  const moves = or(
    parentId === undefined ? undefined : sql`${item.parentId} is distinct from ${parentId}`,
    pinMoves(pinned),
  );

  if (moves === undefined) {
    return;
  }

  const moving = and(eq(item.accountId, accountId), anyOf(item.id, ids), moves);
  const any = await tx.select({ id: item.id }).from(item).where(moving).limit(1);

  if (any.length === 0) {
    return;
  }

  const seq = await scope.seq();
  await tx
    .update(item)
    .set({ parentId, pinnedAt: pinnedAtOf(pinned, now), seq, updatedAt: now })
    .where(moving);
};

const organizeSwept = async (
  scope: WriteScope,
  ids: readonly string[],
  verb: Extract<SweepVerb, { kind: "organize" }>,
) => {
  const filed = await sweepParent(scope, verb.parent, ids);
  await place(scope, filed.ids, { parentId: filed.parentId, pinned: verb.pinned });
};

export const sweepItems = async (
  scope: WriteScope,
  swept: z.output<typeof sweptSchema>,
  verb: SweepVerb,
) => {
  const items = await sweptItems(scope.tx, scope.accountId, swept);
  const ids = items.map(({ id }) => id);
  const inDeleted = items.flatMap(({ deleted, id }) => (deleted ? [id] : []));
  const answer = (refused: readonly string[]) => ({ items: ids.length, refused: [...refused] });

  if (ids.length === 0) {
    return answer([]);
  }

  switch (verb.kind) {
    case "delete": {
      await toDeleted(
        scope,
        items.flatMap(({ deleted, id }) => (deleted ? [] : [id])),
      );

      return answer([]);
    }

    case "restore": {
      const restored = await restoreDeleted(scope, inDeleted);

      return answer(inDeleted.filter((id) => !restored.has(id)).toSorted());
    }

    case "purge": {
      await purgeItems(scope, inDeleted);

      return answer([]);
    }

    case "organize": {
      await organizeSwept(scope, ids, verb);

      return answer([]);
    }

    default: {
      throw new Error(`unexpected ${String(verb satisfies never)}`);
    }
  }
};
