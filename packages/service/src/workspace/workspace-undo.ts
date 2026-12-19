import { workspaceItemFieldsSchema } from "@repo/contract/workspace/workspace-item";
import { bodyBlockSchema, BULK_ITEMS_MAX } from "@repo/contract/workspace/workspace-wire";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { savedViewsSchema } from "@repo/contract/workspace/saved-views";
import {
  changeSet,
  changeSetBody,
  changeSetItem,
  changeSetPurge,
  changeSetState,
  item,
  itemBody,
  purgedItem,
} from "@repo/db/workspace-schema";
import { and, asc, desc, eq, exists, gt, isNotNull, lt, or } from "drizzle-orm";
import { z } from "zod";

import { carryBodyVersion, dropEntries, ENTRY_COLUMNS, entryOf } from "./workspace-change-sets.ts";
import { FILING_RULES_STATE, filingRulesIn, putFilingRules } from "../agent/agent-preference.ts";
import { ROUTINE_STATE, routineState } from "../agent/routines.ts";
import { undoStates } from "./change-set-state.ts";
import type { SetState } from "./change-set-state.ts";
import { landItem, landNewItems } from "./workspace-landing.ts";
import type { LiveItemRow } from "./workspace-landing.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal, WorkspaceResult } from "./workspace-refusal.ts";
import { STORED_ITEM_COLUMNS } from "./workspace-rows.ts";
import type { StoredItem } from "./workspace-rows.ts";
import { writeWorkspace } from "./workspace-store.ts";
import type { WorkspaceWriter, WriteScope } from "./workspace-store.ts";
import { revertChangeSets } from "./revert-change.ts";
import { savedViews, VIEWS_STATE, writeViews } from "./saved-views.ts";
import type { BodyEntry, HeldEntry } from "./revert-change.ts";
import { anyOf } from "./set-sql.ts";

const UNDO_TURNS_MAX = 50;
const UNDO_ENTRIES_MAX = BULK_ITEMS_MAX;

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

const lotSchema = undoneSchema.extend({
  more: z.object({ after: z.string(), setId: z.string() }).nullable(),
});

type Lot = z.output<typeof lotSchema>;

const undoable = (db: DbExecutor, accountId: string, threadId: string) =>
  and(
    eq(changeSet.accountId, accountId),
    eq(changeSet.threadId, threadId),
    isNotNull(changeSet.sealedAt),
    or(
      exists(
        db
          .select({ id: changeSetItem.changeSetId })
          .from(changeSetItem)
          .where(
            and(
              eq(changeSetItem.accountId, changeSet.accountId),
              eq(changeSetItem.changeSetId, changeSet.id),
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
  readonly items: ReadonlyMap<string, HeldEntry>;
}

const entriesOf = async (
  scope: WriteScope,
  setIds: readonly string[],
  itemIds: readonly string[] | null,
) => {
  const { accountId, tx } = scope;

  const [fields, bodies] = await Promise.all([
    tx
      .select({
        ...ENTRY_COLUMNS,
        ...STORED_ITEM_COLUMNS,
        bodyVersion: itemBody.version,
        changeSetId: changeSetItem.changeSetId,
      })
      .from(changeSetItem)
      .innerJoin(
        item,
        and(eq(item.accountId, changeSetItem.accountId), eq(item.id, changeSetItem.itemId)),
      )
      .innerJoin(
        itemBody,
        and(eq(itemBody.accountId, changeSetItem.accountId), eq(itemBody.itemId, item.id)),
      )
      .where(
        and(
          eq(changeSetItem.accountId, accountId),
          anyOf(changeSetItem.changeSetId, setIds),
          itemIds === null ? undefined : anyOf(changeSetItem.itemId, itemIds),
        ),
      ),
    tx
      .select({
        blocksBefore: changeSetBody.blocksBefore,
        changeSetId: changeSetBody.changeSetId,
        itemId: changeSetBody.itemId,
        versionAfter: changeSetBody.versionAfter,
        versionBefore: changeSetBody.versionBefore,
      })
      .from(changeSetBody)
      .where(
        and(
          eq(changeSetBody.accountId, accountId),
          anyOf(changeSetBody.changeSetId, setIds),
          itemIds === null ? undefined : anyOf(changeSetBody.itemId, itemIds),
        ),
      ),
  ]);

  const bodyOf = new Map<string, BodyEntry>(
    bodies.map(({ changeSetId, itemId, ...body }) => [`${changeSetId}/${itemId}`, body]),
  );

  const rows = fields.map(({ bodyVersion, changeSetId, inverse, itemId, made, ...stored }) => ({
    changeSetId,
    held: {
      entry: {
        body: bodyOf.get(`${changeSetId}/${itemId}`) ?? null,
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
        items: new Map(
          rows
            .filter((row) => row.changeSetId === id)
            .map(({ held, stored }) => [stored.id, held] satisfies [string, HeldEntry]),
        ),
      }) satisfies SetEntries,
  );

  return {
    items: new Map<string, StoredItem>(rows.map(({ stored }) => [stored.id, stored])),
    sets,
  };
};

const pickSets = async (scope: WriteScope, target: UndoTarget) => {
  const { accountId, tx } = scope;

  const waiting = await tx
    .select({
      entries: tx.$count(
        changeSetItem,
        and(
          eq(changeSetItem.accountId, changeSet.accountId),
          eq(changeSetItem.changeSetId, changeSet.id),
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
    .select({ itemId: changeSetItem.itemId })
    .from(changeSetItem)
    .where(
      and(
        eq(changeSetItem.accountId, accountId),
        eq(changeSetItem.changeSetId, setId),
        after === null ? undefined : gt(changeSetItem.itemId, after),
      ),
    )
    .orderBy(asc(changeSetItem.itemId))
    .limit(UNDO_ENTRIES_MAX + 1);

  const itemIds = rows.slice(0, UNDO_ENTRIES_MAX).map(({ itemId }) => itemId);
  const last = itemIds.at(-1);

  return {
    itemIds,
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
  [ROUTINE_STATE]: routineState,
  [VIEWS_STATE]: {
    read: async (scope) => {
      const { views } = await savedViews(scope.tx, scope.accountId);

      return z.json().parse(views);
    },
    write: async (scope, _key, value) => {
      await writeViews(scope, savedViewsSchema.parse(value));
    },
  },
} satisfies Record<string, SetState>;

const purgedSchema = z.object({
  blocks: z.array(bodyBlockSchema),
  fields: workspaceItemFieldsSchema,
  itemId: z.string(),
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
      itemId: changeSetPurge.itemId,
    })
    .from(changeSetPurge)
    .where(inSets);

  if (rows.length === 0) {
    return { refused: [], restored: [] };
  }

  const kept = rows.map((row) => purgedSchema.parse(row));

  await tx.delete(changeSetPurge).where(inSets);
  await tx.delete(purgedItem).where(
    and(
      eq(purgedItem.accountId, accountId),
      anyOf(
        purgedItem.id,
        kept.map(({ itemId }) => itemId),
      ),
    ),
  );

  const landed = await landNewItems(
    scope,
    kept.map(({ blocks, fields, itemId }) => ({ blocks, fields, id: itemId })),
  );

  return {
    refused: landed.flatMap((outcome, index) => {
      const itemId = kept[index]?.itemId;

      return outcome.ok || itemId === undefined
        ? []
        : [[itemId, outcome.refusal] satisfies [string, WorkspaceRefusal]];
    }),
    restored: landed.flatMap((outcome) => (outcome.ok ? [outcome.value] : [])),
  };
};

const undoExtras = async (scope: WriteScope, setIds: readonly string[]) => {
  const purges = await undoPurges(scope, setIds);
  const states = await undoStates(scope, setIds, SET_STATES);

  return { ...purges, states: states.reverted.length };
};

const undoLot = async (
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
      : { itemIds: null, more: null };

  const { items, sets } = await entriesOf(scope, setIds, cut.itemIds);
  const verdict = revertChangeSets({ at: scope.now, sets });
  const reverted: LiveItemRow[] = [];
  const refused = new Map<string, WorkspaceRefusal>();

  for (const [itemId, before] of items) {
    const back = verdict.items.get(itemId);

    if (back !== undefined) {
      const landed = await scope.attempt(async (part) => {
        const row = await landItem(part, {
          before,
          body: back.blocks,
          fields: back.fields,
          itemId,
        });

        if (back.blocks !== null) {
          await carryBodyVersion(part, itemId, back.bodyVersion);
        }

        return row;
      });

      if (landed.ok) {
        reverted.push(landed.value);
      } else {
        refused.set(itemId, landed.refusal);
      }
    }
  }

  const extras =
    window === null ? await undoExtras(scope, setIds) : { refused: [], restored: [], states: 0 };

  for (const [itemId, refusal] of extras.refused) {
    refused.set(itemId, refusal);
  }

  reverted.push(...extras.restored);

  const [first] = refused.values();

  if (first !== undefined && reverted.length === 0 && extras.states === 0 && refuseHeldBack) {
    refuse(first);
  }

  const keptIds = new Set(verdict.kept.map((kept) => `${kept.setId}/${kept.itemId}`));
  await dropEntries(
    scope,
    sets.map((set) => ({
      changeSetId: set.id,
      itemIds: [...set.items.keys()].filter(
        (itemId) => !keptIds.has(`${set.id}/${itemId}`) && !refused.has(itemId),
      ),
    })),
  );

  return {
    kept: [...new Set(verdict.kept.map((kept) => kept.itemId))]
      .filter((id) => !refused.has(id))
      .toSorted(),
    more: cut.more,
    next,
    refused: [...refused.keys()].toSorted(),
    reverted: reverted.map((row) => row.id).toSorted(),
  } satisfies z.input<typeof lotSchema>;
};

export const undoTurns = async (writer: WorkspaceWriter, target: UndoTarget) => {
  const land = async (window: SetWindow | null, refuseHeldBack: boolean) =>
    await writeWorkspace(
      writer,
      { answer: lotSchema, opId: undefined },
      async (scope) => await undoLot(scope, target, window, refuseHeldBack),
    );

  const first = await land(null, true);

  if (!first.ok) {
    return first;
  }

  const lots: Lot[] = [first.value];

  for (let lot: Lot = first.value; lot.more !== null;) {
    const landed = await land(
      lot.more,
      lots.every(({ reverted }) => reverted.length === 0),
    );

    if (!landed.ok) {
      return landed;
    }

    lot = landed.value;
    lots.push(lot);
  }

  const all = (pick: (lot: Undone) => readonly string[]) =>
    [...new Set(lots.flatMap(pick))].toSorted();

  return {
    ok: true,
    value: {
      kept: all((lot) => lot.kept),
      next: first.value.next,
      refused: all((lot) => lot.refused),
      reverted: all((lot) => lot.reverted),
    },
  } satisfies WorkspaceResult<Undone>;
};
