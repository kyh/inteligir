import { workspaceFileFieldsSchema } from "@repo/contract/workspace/workspace-file";
import { bodyBlockSchema, BULK_FILES_MAX } from "@repo/contract/workspace/workspace-wire";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { viewsSchema } from "@repo/contract/workspace/views";
import {
  changeSet,
  changeSetBody,
  changeSetFile,
  changeSetPurge,
  changeSetState,
  file,
  fileBody,
  purgedFile,
} from "@repo/db/workspace-schema";
import { and, asc, desc, eq, exists, gt, isNotNull, lt, or } from "drizzle-orm";
import { z } from "zod";

import { carryBodyVersion, dropEntries, ENTRY_COLUMNS, entryOf } from "./workspace-change-sets.ts";
import { FILING_RULES_STATE, filingRulesIn, putFilingRules } from "../agent/agent-preference.ts";
import { ROUTINE_STATE, routineState } from "../agent/routines.ts";
import { undoStates } from "./change-set-state.ts";
import type { SetState } from "./change-set-state.ts";
import { writeFile, writeNewFiles } from "./file-writes.ts";
import type { LiveFileRow } from "./file-writes.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal, WorkspaceResult } from "./workspace-refusal.ts";
import { STORED_FILE_COLUMNS } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import { writeWorkspace } from "./workspace-store.ts";
import type { WorkspaceWriter, WriteScope } from "./workspace-store.ts";
import { revertChangeSets } from "./revert-change.ts";
import { savedViews, VIEWS_STATE, writeViews } from "./workspace-views.ts";
import { PROPERTIES_STATE, propertiesState } from "./workspace-properties.ts";
import { AI_READING_STATE, aiReadingState } from "./ai-reading.ts";
import { AUTOMATIONS_STATE, automationsState } from "./workspace-automations.ts";
import type { BodyEntry, HeldEntry } from "./revert-change.ts";
import { anyOf } from "./set-sql.ts";

const UNDO_TURNS_MAX = 50;
const UNDO_ENTRIES_MAX = BULK_FILES_MAX;

type UndoTarget =
  | { readonly threadId: string; readonly turn: number }
  | { readonly threadId: string; readonly before?: number | undefined };

const undoneSchema = z.object({
  kept: z.array(z.string()),
  next: z.number().nullable(),
  refused: z.array(z.string()),
  reverted: z.array(z.string()),
});

type Undone = z.output<typeof undoneSchema>;

interface SetWindow {
  readonly setId: string;
  readonly after: string | null;
}

const batchSchema = undoneSchema.extend({
  more: z.object({ after: z.string(), setId: z.string() }).nullable(),
});

type Batch = z.output<typeof batchSchema>;

const undoable = (db: DbExecutor, accountId: string, threadId: string) =>
  and(
    eq(changeSet.accountId, accountId),
    eq(changeSet.threadId, threadId),
    isNotNull(changeSet.sealedAt),
    or(
      exists(
        db
          .select({ id: changeSetFile.changeSetId })
          .from(changeSetFile)
          .where(
            and(
              eq(changeSetFile.accountId, changeSet.accountId),
              eq(changeSetFile.changeSetId, changeSet.id),
            ),
          ),
      ),
      exists(
        db
          .select({ id: changeSetState.changeSetId })
          .from(changeSetState)
          .where(
            and(
              eq(changeSetState.accountId, changeSet.accountId),
              eq(changeSetState.changeSetId, changeSet.id),
            ),
          ),
      ),
      exists(
        db
          .select({ id: changeSetPurge.changeSetId })
          .from(changeSetPurge)
          .where(
            and(
              eq(changeSetPurge.accountId, changeSet.accountId),
              eq(changeSetPurge.changeSetId, changeSet.id),
            ),
          ),
      ),
    ),
  );

const turnsOf = (target: UndoTarget) => {
  if ("turn" in target) {
    return eq(changeSet.turn, target.turn);
  }

  return target.before === undefined ? undefined : lt(changeSet.turn, target.before);
};

export const undoableTurns = async (db: DbExecutor, accountId: string, threadId: string) => {
  const rows = await db
    .select({ turn: changeSet.turn })
    .from(changeSet)
    .where(undoable(db, accountId, threadId))
    .orderBy(asc(changeSet.turn));

  return rows.map(({ turn }) => turn);
};

interface SetEntries {
  readonly id: string;
  readonly files: ReadonlyMap<string, HeldEntry>;
}

const entriesOf = async (
  scope: WriteScope,
  setIds: readonly string[],
  fileIds: readonly string[] | null,
) => {
  const { accountId, tx } = scope;

  const [fields, bodies] = await Promise.all([
    tx
      .select({
        ...ENTRY_COLUMNS,
        ...STORED_FILE_COLUMNS,
        bodyVersion: fileBody.version,
        changeSetId: changeSetFile.changeSetId,
      })
      .from(changeSetFile)
      .innerJoin(
        file,
        and(eq(file.accountId, changeSetFile.accountId), eq(file.id, changeSetFile.fileId)),
      )
      .innerJoin(
        fileBody,
        and(eq(fileBody.accountId, changeSetFile.accountId), eq(fileBody.fileId, file.id)),
      )
      .where(
        and(
          eq(changeSetFile.accountId, accountId),
          anyOf(changeSetFile.changeSetId, setIds),
          fileIds === null ? undefined : anyOf(changeSetFile.fileId, fileIds),
        ),
      ),
    tx
      .select({
        blocksBefore: changeSetBody.blocksBefore,
        changeSetId: changeSetBody.changeSetId,
        fileId: changeSetBody.fileId,
        versionAfter: changeSetBody.versionAfter,
        versionBefore: changeSetBody.versionBefore,
      })
      .from(changeSetBody)
      .where(
        and(
          eq(changeSetBody.accountId, accountId),
          anyOf(changeSetBody.changeSetId, setIds),
          fileIds === null ? undefined : anyOf(changeSetBody.fileId, fileIds),
        ),
      ),
  ]);

  const bodyOf = new Map<string, BodyEntry>(
    bodies.map(({ changeSetId, fileId, ...body }) => [`${changeSetId}/${fileId}`, body]),
  );

  const rows = fields.map(({ bodyVersion, changeSetId, inverse, fileId, made, ...stored }) => ({
    changeSetId,
    held: {
      entry: {
        body: bodyOf.get(`${changeSetId}/${fileId}`) ?? null,
        fields: entryOf({ inverse, made }),
      },
      now: { bodyVersion, fields: stored.fields },
    },
    stored,
  }));

  const sets = setIds.map(
    (id) =>
      ({
        id,
        files: new Map(
          rows
            .filter((row) => row.changeSetId === id)
            .map(({ held, stored }) => [stored.id, held] satisfies [string, HeldEntry]),
        ),
      }) satisfies SetEntries,
  );

  return {
    files: new Map<string, StoredFile>(rows.map(({ stored }) => [stored.id, stored])),
    sets,
  };
};

const pickSets = async (scope: WriteScope, target: UndoTarget) => {
  const { accountId, tx } = scope;

  const waiting = await tx
    .select({
      entries: tx.$count(
        changeSetFile,
        and(
          eq(changeSetFile.accountId, changeSet.accountId),
          eq(changeSetFile.changeSetId, changeSet.id),
        ),
      ),
      id: changeSet.id,
      turn: changeSet.turn,
    })
    .from(changeSet)
    .where(and(undoable(tx, accountId, target.threadId), turnsOf(target)))
    .orderBy(desc(changeSet.turn))
    .limit(UNDO_TURNS_MAX + 1);

  const sets: typeof waiting = [];
  let entries = 0;

  for (const set of waiting.slice(0, UNDO_TURNS_MAX)) {
    if (sets.length > 0 && entries + set.entries > UNDO_ENTRIES_MAX) {
      break;
    }

    sets.push(set);
    entries += set.entries;
  }

  return {
    next: waiting.length > sets.length ? (sets.at(-1)?.turn ?? null) : null,
    setIds: sets.map((set) => set.id),
  };
};

const windowOf = async (scope: WriteScope, { after, setId }: SetWindow) => {
  const { accountId, tx } = scope;

  const rows = await tx
    .select({ fileId: changeSetFile.fileId })
    .from(changeSetFile)
    .where(
      and(
        eq(changeSetFile.accountId, accountId),
        eq(changeSetFile.changeSetId, setId),
        after === null ? undefined : gt(changeSetFile.fileId, after),
      ),
    )
    .orderBy(asc(changeSetFile.fileId))
    .limit(UNDO_ENTRIES_MAX + 1);

  const fileIds = rows.slice(0, UNDO_ENTRIES_MAX).map(({ fileId }) => fileId);
  const last = fileIds.at(-1);

  return {
    fileIds,
    more: rows.length > UNDO_ENTRIES_MAX && last !== undefined ? { after: last, setId } : null,
  };
};

const SET_STATES = {
  [FILING_RULES_STATE]: {
    read: async (scope) => await filingRulesIn(scope),
    write: async (scope, _key, value) => {
      await putFilingRules(scope, z.string().catch("").parse(value));
    },
  },
  [AI_READING_STATE]: aiReadingState,
  [PROPERTIES_STATE]: propertiesState,
  [AUTOMATIONS_STATE]: automationsState,
  [ROUTINE_STATE]: routineState,
  [VIEWS_STATE]: {
    read: async (scope) => {
      const { views } = await savedViews(scope.tx, scope.accountId);

      return z.json().parse(views);
    },
    write: async (scope, _key, value) => {
      await writeViews(scope, viewsSchema.parse(value));
    },
  },
} satisfies Record<string, SetState>;

const purgedSchema = z.object({
  blocks: z.array(bodyBlockSchema),
  fields: workspaceFileFieldsSchema,
  fileId: z.string(),
});

const undoPurges = async (scope: WriteScope, setIds: readonly string[]) => {
  const { accountId, tx } = scope;

  const inSets = and(
    eq(changeSetPurge.accountId, accountId),
    anyOf(changeSetPurge.changeSetId, setIds),
  );

  const rows = await tx
    .select({
      blocks: changeSetPurge.blocks,
      fields: changeSetPurge.fields,
      fileId: changeSetPurge.fileId,
    })
    .from(changeSetPurge)
    .where(inSets);

  if (rows.length === 0) {
    return { refused: [], restored: [] };
  }

  const kept = rows.map((row) => purgedSchema.parse(row));

  await tx.delete(changeSetPurge).where(inSets);
  await tx.delete(purgedFile).where(
    and(
      eq(purgedFile.accountId, accountId),
      anyOf(
        purgedFile.id,
        kept.map(({ fileId }) => fileId),
      ),
    ),
  );

  const outcomes = await writeNewFiles(
    scope,
    kept.map(({ blocks, fields, fileId }) => ({ blocks, fields, id: fileId })),
  );

  return {
    refused: outcomes.flatMap((outcome, index) => {
      const fileId = kept[index]?.fileId;

      return outcome.ok || fileId === undefined
        ? []
        : [[fileId, outcome.refusal] satisfies [string, WorkspaceRefusal]];
    }),
    restored: outcomes.flatMap((outcome) => (outcome.ok ? [outcome.value] : [])),
  };
};

const undoFilesIn = async (
  scope: WriteScope,
  target: UndoTarget,
  window: SetWindow | null,
  refuseHeldBack: boolean,
) => {
  const { next, setIds } =
    window === null ? await pickSets(scope, target) : { next: null, setIds: [window.setId] };

  const [only] = setIds;

  const cut =
    setIds.length === 1 && only !== undefined
      ? await windowOf(scope, window ?? { after: null, setId: only })
      : { fileIds: null, more: null };

  const { files, sets } = await entriesOf(scope, setIds, cut.fileIds);
  const verdict = revertChangeSets({ at: scope.now, sets });
  const reverted: LiveFileRow[] = [];
  const refused = new Map<string, WorkspaceRefusal>();
  // Settings go back before files do, so a file's old property values land on the definitions
  // they were written under.
  const states = window === null ? await undoStates(scope, setIds, SET_STATES) : null;

  for (const [fileId, before] of files) {
    const back = verdict.files.get(fileId);

    if (back !== undefined) {
      const outcome = await scope.savepoint(async (part) => {
        const row = await writeFile(part, {
          automated: true,
          before,
          body: back.blocks,
          fields: back.fields,
          fileId,
        });

        if (back.blocks !== null) {
          await carryBodyVersion(part, fileId, back.bodyVersion);
        }

        return row;
      });

      if (outcome.ok) {
        reverted.push(outcome.value);
      } else {
        refused.set(fileId, outcome.refusal);
      }
    }
  }

  const extras = window === null ? await undoPurges(scope, setIds) : { refused: [], restored: [] };

  for (const [fileId, refusal] of extras.refused) {
    refused.set(fileId, refusal);
  }

  reverted.push(...extras.restored);

  const [first] = refused.values();

  if (
    first !== undefined &&
    reverted.length === 0 &&
    (states?.reverted.length ?? 0) === 0 &&
    refuseHeldBack
  ) {
    refuse(first);
  }

  const keptIds = new Set(verdict.kept.map((kept) => `${kept.setId}/${kept.fileId}`));
  await dropEntries(
    scope,
    sets.map((set) => ({
      changeSetId: set.id,
      fileIds: [...set.files.keys()].filter(
        (fileId) => !keptIds.has(`${set.id}/${fileId}`) && !refused.has(fileId),
      ),
    })),
  );

  return {
    kept: [...new Set(verdict.kept.map((kept) => kept.fileId))]
      .filter((id) => !refused.has(id))
      .toSorted(),
    more: cut.more,
    next,
    refused: [...refused.keys()].toSorted(),
    reverted: reverted.map((row) => row.id).toSorted(),
  } satisfies z.input<typeof batchSchema>;
};

export const undoTurns = async (writer: WorkspaceWriter, target: UndoTarget) => {
  const undoBatch = async (window: SetWindow | null, refuseHeldBack: boolean) =>
    await writeWorkspace(
      writer,
      { answer: batchSchema, opId: undefined },
      async (scope) => await undoFilesIn(scope, target, window, refuseHeldBack),
    );

  const first = await undoBatch(null, true);

  if (!first.ok) {
    return first;
  }

  const batches: Batch[] = [first.value];

  for (let batch: Batch = first.value; batch.more !== null;) {
    const next = await undoBatch(
      batch.more,
      batches.every(({ reverted }) => reverted.length === 0),
    );

    if (!next.ok) {
      return next;
    }

    batch = next.value;
    batches.push(batch);
  }

  const all = (pick: (batch: Undone) => readonly string[]) =>
    [...new Set(batches.flatMap(pick))].toSorted();

  return {
    ok: true,
    value: {
      kept: all((batch) => batch.kept),
      next: first.value.next,
      refused: all((batch) => batch.refused),
      reverted: all((batch) => batch.reverted),
    },
  } satisfies WorkspaceResult<Undone>;
};
