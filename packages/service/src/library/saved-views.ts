import { viewsWith, viewsWithout } from "@repo/contract/library/saved-views";
import type { SavedView } from "@repo/contract/library/saved-views";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { libraryState } from "@repo/db/library-schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "./change-set-state.ts";
import { mintLibraryId } from "./library-ids.ts";
import { refuse } from "./library-refusal.ts";
import type { WriteScope } from "./library-store.ts";

export const savedViews = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({
      head: libraryState.head,
      views: libraryState.views,
      viewsSeq: libraryState.viewsSeq,
    })
    .from(libraryState)
    .where(eq(libraryState.accountId, accountId));

  return row ?? { head: 0, views: [], viewsSeq: 0 };
};

export const VIEWS_STATE = "views";

const viewsJson = (views: readonly SavedView[]) => z.json().parse(views);

export const writeViews = async (scope: WriteScope, views: readonly SavedView[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(libraryState)
    .set({ views: [...views], viewsSeq: seq })
    .where(eq(libraryState.accountId, scope.accountId));

  return { seq };
};

const keepViews = async (
  scope: WriteScope,
  before: readonly SavedView[],
  views: readonly SavedView[],
) => {
  await recordState(scope, VIEWS_STATE, { after: viewsJson(views), before: viewsJson(before) });

  return await writeViews(scope, views);
};

export const saveView = async (
  scope: WriteScope,
  { id, ...view }: Omit<SavedView, "id"> & { readonly id?: string | undefined },
) => {
  const { views } = await savedViews(scope.tx, scope.accountId);
  const kept = { ...view, id: id ?? mintLibraryId(scope.now) };

  const { seq } = await keepViews(
    scope,
    views,
    viewsWith(views, kept) ?? refuse({ kind: "too-large" }),
  );

  return { id: kept.id, seq };
};

export const removeView = async (scope: WriteScope, id: string) => {
  const { head, views } = await savedViews(scope.tx, scope.accountId);

  if (!views.some((view) => view.id === id)) {
    return { seq: head };
  }

  return await keepViews(scope, views, viewsWithout(views, id));
};
