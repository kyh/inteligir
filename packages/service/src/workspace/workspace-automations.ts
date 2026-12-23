import {
  automated,
  automationsSchema,
  automationsWith,
  automationsWithout,
} from "@repo/contract/workspace/automations";
import type { Automation } from "@repo/contract/workspace/automations";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, workspaceState } from "@repo/db/workspace-schema";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "./change-set-state.ts";
import type { SetState } from "./change-set-state.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFile } from "./workspace-rows.ts";
import { anyOf } from "./set-sql.ts";
import type { WriteScope } from "./workspace-store.ts";

export const AUTOMATIONS_STATE = "automations";

export const automationsOf = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({ automations: workspaceState.automations })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.automations ?? [];
};

const rulesJson = (rules: readonly Automation[]) => z.json().parse(rules);

const writeRules = async (scope: WriteScope, rules: readonly Automation[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(workspaceState)
    .set({ automations: [...rules], schemaSeq: seq })
    .where(eq(workspaceState.accountId, scope.accountId));

  return { seq };
};

export const keepRules = async (
  scope: WriteScope,
  before: readonly Automation[],
  rules: readonly Automation[],
) => {
  await recordState(scope, AUTOMATIONS_STATE, {
    after: rulesJson(rules),
    before: rulesJson(before),
  });

  return await writeRules(scope, rules);
};

/** Undo puts the automations back as they were before the change. */
export const automationsState = {
  read: async (scope) => rulesJson(await automationsOf(scope.tx, scope.accountId)),
  write: async (scope, _key, value) => {
    await writeRules(scope, automationsSchema.parse(value));
  },
} satisfies SetState;

const liveFolder = async (scope: WriteScope, folderId: string) => {
  const folder = await readFile(scope.tx, scope.accountId, folderId);

  return folder !== null && folder.fields.kind === "folder" && folder.fields.deletedAt === null;
};

export const saveAutomation = async (
  scope: WriteScope,
  { id, ...rule }: Omit<Automation, "id"> & { readonly id?: string | undefined },
) => {
  const before = await automationsOf(scope.tx, scope.accountId);
  const kept: Automation = { ...rule, id: id ?? mintWorkspaceId(scope.now) };

  for (const folderId of [kept.folderId, kept.moveTo]) {
    if (folderId !== null && !(await liveFolder(scope, folderId))) {
      return refuse({ kind: "not-found" });
    }
  }

  const { seq } = await keepRules(scope, before, automationsWith(before, kept));

  return { id: kept.id, seq };
};

export const removeAutomation = async (scope: WriteScope, id: string) => {
  const before = await automationsOf(scope.tx, scope.accountId);

  return await keepRules(scope, before, automationsWithout(before, id));
};

const liveFolders = async (scope: WriteScope, rules: readonly Automation[]) => {
  const asked = rules.flatMap((rule) => (rule.moveTo === null ? [] : [rule.moveTo]));

  if (asked.length === 0) {
    return new Set<string>();
  }

  const rows = await scope.tx
    .select({ id: file.id })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        anyOf(file.id, asked),
        eq(file.kind, "folder"),
        isNull(file.deletedAt),
      ),
    );

  return new Set(rows.map((row) => row.id));
};

/** What the account's automations make of a change, or null when none fires. */
export const automatedFields = async (
  scope: WriteScope,
  before: WorkspaceFileFields,
  after: WorkspaceFileFields,
) => {
  if (before.kind === "folder" && after.parentId !== before.parentId) {
    return null;
  }

  const rules = await automationsOf(scope.tx, scope.accountId);
  const live = rules.filter((rule) => !rule.paused);

  if (live.length === 0) {
    return null;
  }

  const folders = await liveFolders(scope, live);

  return automated(live, before, after, (folderId) => folders.has(folderId));
};
