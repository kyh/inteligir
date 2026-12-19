import type { sweptSchema } from "@repo/contract/workspace/workspace-wire";
import type { sweepVerbSchema } from "@repo/contract/rpc/workspace-contract";
import { file } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";

import { sweepParent } from "./workspace-parents.ts";
import { purgeFiles, restoreDeleted } from "./workspace-files.ts";
import { sweptFiles } from "./workspace-listing.ts";
import type { WriteScope } from "./workspace-store.ts";
import { anyOf } from "./set-sql.ts";

type SweepVerb = z.infer<typeof sweepVerbSchema>;

export const sweptAnswerSchema = z.object({
  files: z.number(),
  refused: z.array(z.string()),
});

const toDeleted = async (scope: WriteScope, ids: readonly string[]) => {
  if (ids.length === 0) {
    return;
  }

  const { accountId, now, tx } = scope;
  const seq = await scope.seq();
  await tx
    .update(file)
    .set({ deletedAt: now, seq, updatedAt: now })
    .where(
      and(
        eq(file.accountId, accountId),
        or(anyOf(file.id, ids), and(anyOf(file.ownerId, ids), isNull(file.deletedAt))),
      ),
    );
};

const pinnedAtOf = (pinned: boolean | undefined, now: number) => {
  if (pinned === undefined) {
    return;
  }

  return pinned ? sql`coalesce(${file.pinnedAt}, ${now})` : null;
};

const pinMoves = (pinned: boolean | undefined) => {
  if (pinned === undefined) {
    return;
  }

  return pinned ? isNull(file.pinnedAt) : isNotNull(file.pinnedAt);
};

interface Placing {
  readonly parentId: string | null | undefined;
  readonly pinned: boolean | undefined;
}

const place = async (scope: WriteScope, ids: readonly string[], placing: Placing) => {
  const { accountId, now, tx } = scope;
  const { parentId, pinned } = placing;

  const moves = or(
    parentId === undefined ? undefined : sql`${file.parentId} is distinct from ${parentId}`,
    pinMoves(pinned),
  );

  if (moves === undefined) {
    return;
  }

  const moving = and(eq(file.accountId, accountId), anyOf(file.id, ids), moves);
  const any = await tx.select({ id: file.id }).from(file).where(moving).limit(1);

  if (any.length === 0) {
    return;
  }

  const seq = await scope.seq();
  await tx
    .update(file)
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

export const sweepFiles = async (
  scope: WriteScope,
  swept: z.output<typeof sweptSchema>,
  verb: SweepVerb,
) => {
  const files = await sweptFiles(scope.tx, scope.accountId, swept);
  const ids = files.map(({ id }) => id);
  const inDeleted = files.flatMap(({ deleted, id }) => (deleted ? [id] : []));
  const answer = (refused: readonly string[]) => ({ files: ids.length, refused: [...refused] });

  if (ids.length === 0) {
    return answer([]);
  }

  switch (verb.kind) {
    case "delete": {
      await toDeleted(
        scope,
        files.flatMap(({ deleted, id }) => (deleted ? [] : [id])),
      );

      return answer([]);
    }

    case "restore": {
      const restored = await restoreDeleted(scope, inDeleted);

      return answer(inDeleted.filter((id) => !restored.has(id)).toSorted());
    }

    case "purge": {
      await purgeFiles(scope, inDeleted);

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
