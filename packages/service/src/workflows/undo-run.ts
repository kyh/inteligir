import { deedSchema } from "@repo/contract/workflows/workflows-schema";
import { getVaultDb } from "@repo/db/drizzle-client";
import { workflowChange, workflowRun, workflowRunStep } from "@repo/db/drizzle-schema-vault";
import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { RefusalError } from "../vault/refusal-error.ts";
import { hashOf } from "../vault/content-hash.ts";
import { changeVault } from "../vault/vault-store.ts";
import type { VaultChanges } from "../vault/vault-store.ts";

type Kept = Pick<typeof workflowChange.$inferSelect, "after" | "before" | "path">;

interface Undoing {
  readonly changes: readonly Kept[];
  readonly moves: readonly { from: string; to: string }[];
}

const lastLeft = (changes: readonly Kept[]) =>
  new Map(changes.map(({ after, path }) => [path, after]));

const firstFound = (changes: readonly Kept[]) =>
  new Map(changes.toReversed().map(({ before, path }) => [path, before]));

const putBack = async (files: VaultChanges, { changes, moves }: Undoing) => {
  const kept = new Set<string>();

  for (const [path, after] of lastLeft(changes)) {
    // oxlint-disable-next-line no-await-in-loop -- a run changes a few notes, each read on its own
    const file = await files.find(path);

    if ((file?.hash ?? null) !== after) {
      kept.add(path);
    }
  }

  // WARNING: a note moved and then changed stays where it is, and putting the old one back would make two.
  for (const { from, to } of moves.toReversed()) {
    if (kept.has(to) || kept.has(from)) {
      kept.add(from).add(to);
    }
  }

  const back = [...firstFound(changes)].filter(([path]) => !kept.has(path));

  for (const [path, before] of back) {
    if (before === null) {
      files.remove(path);
    }
  }

  for (const [path, before] of back) {
    if (before !== null) {
      files.putText(path, before);
    }
  }

  const from = new Set(moves.map((move) => move.from));

  return [...kept].filter((path) => !from.has(path));
};

const readUndoing = async (userId: string, runId: string) => {
  const db = getVaultDb(userId);

  const changes = await db
    .select({
      after: workflowChange.after,
      before: workflowChange.before,
      path: workflowChange.path,
    })
    .from(workflowChange)
    .where(eq(workflowChange.runId, runId))
    .orderBy(asc(workflowChange.position));

  const steps = await db
    .select({ did: workflowRunStep.did })
    .from(workflowRunStep)
    .where(eq(workflowRunStep.runId, runId))
    .orderBy(asc(workflowRunStep.endedAt));

  return {
    changes,
    moves: steps
      .flatMap(({ did }) => z.array(deedSchema).parse(did))
      .flatMap(({ path, to }) => (to === null ? [] : [{ from: path, to }])),
  } satisfies Undoing;
};

/** Puts back the notes a run changed, and answers those it left because they changed since. */
export const undoRun = async (userId: string, runId: string) => {
  const db = getVaultDb(userId);
  const undone = and(eq(workflowRun.id, runId), inArray(workflowRun.state, ["done", "failed"]));

  const [run] = await db.select({ isTrial: workflowRun.isTrial }).from(workflowRun).where(undone);

  if (run === undefined || run.isTrial) {
    throw new RefusalError("This run can't be undone.");
  }

  const undoing = await readUndoing(userId, runId);

  const end = db.update(workflowRun).set({ state: "undone" }).where(undone);

  const kept = await changeVault(userId, async (files) => await putBack(files, undoing), {
    along: () => [end],
  });

  // WARNING: nothing is written, this run's end either, when there was nothing to put back.
  await end;

  return kept;
};

/** What keeps a change so it can be undone. */
export const keepChange = (
  userId: string,
  { runId, stepId }: { runId: string; stepId: string },
  { before, now, path }: { before: string | null; now: string | null; path: string },
) =>
  getVaultDb(userId)
    .insert(workflowChange)
    .values({ after: now === null ? null : hashOf(now), before, path, runId, stepId });
