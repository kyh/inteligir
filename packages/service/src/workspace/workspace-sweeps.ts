import type { sweptSchema } from "@repo/contract/workspace/workspace-wire";
import type { sweepVerbSchema } from "@repo/contract/rpc/workspace-contract";
import { file } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";

import { sweepParent, withContents } from "./workspace-parents.ts";
import { deleteFiles, purgeFiles, restoreDeleted } from "./workspace-files.ts";
import { sweptFiles } from "./workspace-listing.ts";
import type { WriteScope } from "./workspace-store.ts";
import { anyOf } from "./set-sql.ts";

type SweepVerb = z.infer<typeof sweepVerbSchema>;

export const sweptAnswerSchema = z.object({
  files: z.number(),
  refused: z.array(z.string()),
});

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

const answer = (moved: readonly string[], refused: readonly string[] = []) => ({
  files: moved.length,
  refused: [...refused],
});

export const sweepFiles = async (
  scope: WriteScope,
  swept: z.output<typeof sweptSchema>,
  verb: SweepVerb,
) => {
  const files = await sweptFiles(scope.tx, scope.accountId, swept);
  const ids = files.map(({ id }) => id);

  // Deleted narrowed to folders lists them without the files that went with them. Folders show only
  // in Deleted, so no other scope can miss any.
  const wholeInDeleted = async () =>
    await withContents(
      scope,
      files.flatMap(({ deleted, id }) => (deleted ? [id] : [])),
      swept.except,
    );

  if (ids.length === 0) {
    return answer(ids);
  }

  switch (verb.kind) {
    case "delete": {
      await deleteFiles(
        scope,
        files.flatMap(({ deleted, id }) => (deleted ? [] : [id])),
      );

      return answer(ids);
    }

    case "restore": {
      const inDeleted = await wholeInDeleted();
      const restored = await restoreDeleted(scope, inDeleted);

      return answer(inDeleted, inDeleted.filter((id) => !restored.has(id)).toSorted());
    }

    case "purge": {
      const inDeleted = await wholeInDeleted();
      await purgeFiles(scope, inDeleted);

      return answer(inDeleted);
    }

    case "organize": {
      await organizeSwept(scope, ids, verb);

      return answer(ids);
    }

    default: {
      throw new Error(`unexpected ${String(verb satisfies never)}`);
    }
  }
};
