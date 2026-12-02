import { rulesWith, rulesWithout } from "@repo/contract/library/library-rules";
import type { LibraryRule } from "@repo/contract/library/library-rules";
import { viewsWith, viewsWithout } from "@repo/contract/library/saved-views";
import type { SavedView } from "@repo/contract/library/saved-views";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { item, libraryState } from "@repo/db/library-schema";
import { and, eq, isNull } from "drizzle-orm";

import { refuse } from "./library-refusal.ts";
import type { WriteScope } from "./library-store.ts";

export const savedViews = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({
      head: libraryState.head,
      rules: libraryState.rules,
      views: libraryState.views,
      viewsSeq: libraryState.viewsSeq,
    })
    .from(libraryState)
    .where(eq(libraryState.accountId, accountId));

  return row ?? { head: 0, rules: [], views: [], viewsSeq: 0 };
};

const keepViews = async (scope: WriteScope, views: readonly SavedView[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(libraryState)
    .set({ views: [...views], viewsSeq: seq })
    .where(eq(libraryState.accountId, scope.accountId));

  return { seq };
};

export const saveView = async (scope: WriteScope, view: SavedView) => {
  const { views } = await savedViews(scope.tx, scope.accountId);

  return await keepViews(scope, viewsWith(views, view) ?? refuse({ kind: "too-large" }));
};

export const removeView = async (scope: WriteScope, id: string) => {
  const { head, views } = await savedViews(scope.tx, scope.accountId);

  if (!views.some((view) => view.id === id)) {
    return { seq: head };
  }

  return await keepViews(scope, viewsWithout(views, id));
};

const keepRules = async (scope: WriteScope, rules: readonly LibraryRule[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(libraryState)
    .set({ rules: [...rules], viewsSeq: seq })
    .where(eq(libraryState.accountId, scope.accountId));

  return { seq };
};

const liveFolder = async (scope: WriteScope, id: string) => {
  const [held] = await scope.tx
    .select({ id: item.id })
    .from(item)
    .where(
      and(
        eq(item.accountId, scope.accountId),
        eq(item.id, id),
        eq(item.kind, "folder"),
        isNull(item.deletedAt),
      ),
    );

  return held !== undefined;
};

export const saveRule = async (scope: WriteScope, rule: LibraryRule) => {
  if (!(await liveFolder(scope, rule.parentId))) {
    return refuse({ kind: "not-found" });
  }

  const { rules } = await savedViews(scope.tx, scope.accountId);

  return await keepRules(scope, rulesWith(rules, rule) ?? refuse({ kind: "too-large" }));
};

export const removeRule = async (scope: WriteScope, id: string) => {
  const { head, rules } = await savedViews(scope.tx, scope.accountId);

  if (!rules.some((rule) => rule.id === id)) {
    return { seq: head };
  }

  return await keepRules(scope, rulesWithout(rules, id));
};
