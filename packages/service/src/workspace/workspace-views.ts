import { viewsWith, viewsWithout } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { workspaceState } from "@repo/db/workspace-schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "./change-set-state.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export const savedViews = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({
      head: workspaceState.head,
      views: workspaceState.views,
      schemaSeq: workspaceState.schemaSeq,
    })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row ?? { head: 0, schemaSeq: 0, views: [] };
};

export const VIEWS_STATE = "views";

const viewsJson = (views: readonly View[]) => z.json().parse(views);

export const writeViews = async (scope: WriteScope, views: readonly View[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(workspaceState)
    .set({ schemaSeq: seq, views: [...views] })
    .where(eq(workspaceState.accountId, scope.accountId));

  return { seq };
};

export const keepViews = async (
  scope: WriteScope,
  before: readonly View[],
  views: readonly View[],
) => {
  await recordState(scope, VIEWS_STATE, { after: viewsJson(views), before: viewsJson(before) });

  return await writeViews(scope, views);
};

export const saveView = async (
  scope: WriteScope,
  { id, ...view }: Omit<View, "id"> & { readonly id?: string | undefined },
) => {
  const { views } = await savedViews(scope.tx, scope.accountId);
  const kept = { ...view, id: id ?? mintWorkspaceId(scope.now) };

  if (kept.source.kind === "folder") {
    const folder = await readFile(scope.tx, scope.accountId, kept.source.folderId);

    if (folder === null || folder.fields.deletedAt !== null) {
      return refuse({ kind: "not-found" });
    }

    if (folder.fields.kind !== "folder") {
      return refuse({ kind: "conflict" });
    }
  }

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
