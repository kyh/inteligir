import { sameJson } from "@repo/contract/workspace/canonical-json";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import { changeSetState } from "@repo/db/workspace-schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import type { WriteScope } from "./workspace-store.ts";
import { anyOf } from "./set-sql.ts";

export interface SetState {
  readonly read: (scope: WriteScope, key: string) => Promise<JsonValue>;
  readonly write: (scope: WriteScope, key: string, value: JsonValue) => Promise<void>;
}

const familyOf = (key: string) => key.split(":", 1)[0] ?? key;

export const recordState = async (
  scope: WriteScope,
  key: string,
  change: { readonly before: JsonValue; readonly after: JsonValue },
) => {
  const setId = await scope.set();

  if (setId === null) {
    return;
  }

  await scope.tx
    .insert(changeSetState)
    .values({ accountId: scope.accountId, changeSetId: setId, key, ...change })
    .onConflictDoUpdate({
      set: { after: change.after },
      target: [changeSetState.accountId, changeSetState.changeSetId, changeSetState.key],
    });
};

const jsonSchema = z.json();

export const undoStates = async (
  scope: WriteScope,
  setIds: readonly string[],
  states: Readonly<Record<string, SetState>>,
) => {
  const { accountId, tx } = scope;

  const rows = await tx
    .select({
      after: changeSetState.after,
      before: changeSetState.before,
      changeSetId: changeSetState.changeSetId,
      key: changeSetState.key,
    })
    .from(changeSetState)
    .where(and(eq(changeSetState.accountId, accountId), anyOf(changeSetState.changeSetId, setIds)));

  const place = new Map(setIds.map((id, index) => [id, index]));
  const kept: string[] = [];
  const reverted: string[] = [];

  for (const row of rows.toSorted(
    (a, b) => (place.get(a.changeSetId) ?? 0) - (place.get(b.changeSetId) ?? 0),
  )) {
    const family = familyOf(row.key);
    const state = Object.hasOwn(states, family) ? states[family] : undefined;

    if (state !== undefined) {
      if (sameJson(await state.read(scope, row.key), jsonSchema.parse(row.after))) {
        await state.write(scope, row.key, jsonSchema.parse(row.before));
        reverted.push(row.key);
      } else {
        kept.push(row.key);
      }
    }
  }

  if (rows.length > 0) {
    await tx
      .delete(changeSetState)
      .where(
        and(eq(changeSetState.accountId, accountId), anyOf(changeSetState.changeSetId, setIds)),
      );
  }

  return { kept, reverted };
};
