import {
  automationsRenamed,
  automationsWithoutProperty,
} from "@repo/contract/workspace/automations";
import type { Automation } from "@repo/contract/workspace/automations";
import { sameJson } from "@repo/contract/workspace/canonical-json";
import {
  propertyDefsSchema,
  propertyRemoved,
  propertySaved,
  typeProperties,
} from "@repo/contract/workspace/properties";
import type {
  PropertyDef,
  PropertyRename,
  PropertySave,
} from "@repo/contract/workspace/properties";
import { viewsRenamed, viewsWithoutProperty } from "@repo/contract/workspace/view-mentions";
import type { View } from "@repo/contract/workspace/views";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, workspaceState } from "@repo/db/workspace-schema";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "./change-set-state.ts";
import type { SetState } from "./change-set-state.ts";
import { automationsOf, keepRules } from "./workspace-automations.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal } from "./workspace-refusal.ts";
import { STORED_FILE_COLUMNS } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { LiveFileRow } from "./file-writes.ts";
import type { WriteScope } from "./workspace-store.ts";
import { keepViews, savedViews } from "./workspace-views.ts";

export const PROPERTIES_STATE = "properties";

export const propertyDefs = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({ properties: workspaceState.properties })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.properties ?? [];
};

const writeDefs = async (scope: WriteScope, defs: readonly PropertyDef[]) => {
  const seq = await scope.seq();

  await scope.tx
    .update(workspaceState)
    .set({ properties: [...defs], schemaSeq: seq })
    .where(eq(workspaceState.accountId, scope.accountId));

  return { seq };
};

const defsJson = (defs: readonly PropertyDef[]) => z.json().parse(defs);

const keepDefs = async (
  scope: WriteScope,
  before: readonly PropertyDef[],
  defs: readonly PropertyDef[],
) => {
  await recordState(scope, PROPERTIES_STATE, { after: defsJson(defs), before: defsJson(before) });

  return await writeDefs(scope, defs);
};

/** Undo puts the definitions back as they were before the change. */
export const propertiesState = {
  read: async (scope) => defsJson(await propertyDefs(scope.tx, scope.accountId)),
  write: async (scope, _key, value) => {
    await writeDefs(scope, propertyDefsSchema.parse(value));
  },
} satisfies SetState;

type Typed =
  | { readonly ok: true; readonly fields: WorkspaceFileFields }
  | { readonly ok: false; readonly refusal: WorkspaceRefusal };

/**
 * Files' fields with each property read as its name's type. A name nothing typed yet takes the
 * type of its first value, and options a value names join the name's options; those changes to
 * the definitions are kept with the write, so its undo takes them back too.
 */
export const typeFields = async (scope: WriteScope, written: readonly WorkspaceFileFields[]) => {
  if (written.every((fields) => Object.keys(fields.properties).length === 0)) {
    return written.map((fields) => ({ fields, ok: true }) satisfies Typed);
  }

  const before = await propertyDefs(scope.tx, scope.accountId);
  let defs: readonly PropertyDef[] = before;

  const typed = written.map((fields) => {
    const outcome = typeProperties(defs, fields.properties);

    if (outcome.kind === "refused") {
      return {
        ok: false,
        refusal: { kind: "property-type", name: outcome.name, type: outcome.type },
      } satisfies Typed;
    }

    ({ defs } = outcome);

    const typedFields: WorkspaceFileFields = { ...fields, properties: outcome.properties };

    return { fields: typedFields, ok: true } satisfies Typed;
  });

  if (!sameJson(defsJson(before), defsJson(defs))) {
    await keepDefs(scope, before, defs);
  }

  return typed;
};

const holdsName = (name: string) =>
  sql`exists (select 1 from jsonb_object_keys(${file.properties}) as k where lower(k) = lower(${name}))`;

type WriteFields = (
  scope: WriteScope,
  before: StoredFile,
  fields: WorkspaceFileFields,
) => Promise<LiveFileRow>;

interface Rewrite {
  readonly name: string;
  readonly next: (
    properties: WorkspaceFileFields["properties"],
  ) => WorkspaceFileFields["properties"];
}

const rewriteFiles = async (
  scope: WriteScope,
  { name, next: rewritten }: Rewrite,
  write: WriteFields,
) => {
  const holding = await scope.tx
    .select(STORED_FILE_COLUMNS)
    .from(file)
    .where(and(eq(file.accountId, scope.accountId), holdsName(name)));

  for (const held of holding) {
    const properties = rewritten(held.fields.properties);

    await write(scope, held, { ...held.fields, properties });
  }
};

const carryViews = async (
  scope: WriteScope,
  carried: (views: readonly View[]) => readonly View[],
) => {
  const { views } = await savedViews(scope.tx, scope.accountId);
  const next = carried(views);

  if (!sameJson(z.json().parse(views), z.json().parse(next))) {
    await keepViews(scope, views, next);
  }
};

const carryAutomations = async (
  scope: WriteScope,
  carried: (rules: readonly Automation[]) => readonly Automation[],
) => {
  const rules = await automationsOf(scope.tx, scope.accountId);
  const next = carried(rules);

  if (!sameJson(z.json().parse(rules), z.json().parse(next))) {
    await keepRules(scope, rules, next);
  }
};

/**
 * Adds or changes a property, carrying every file's value along (`propertySaved`), and every
 * view and automation that names it.
 */
export const saveProperty = async (scope: WriteScope, save: PropertySave, write: WriteFields) => {
  const before = await propertyDefs(scope.tx, scope.accountId);
  const saved = propertySaved(before, save);

  if (saved.kind === "refused") {
    return refuse({ kind: saved.reason });
  }

  const { seq } = await keepDefs(scope, before, saved.defs);

  if (saved.rewrite !== null) {
    const rename: PropertyRename = {
      from: saved.rewrite.name,
      options: save.renamedOptions ?? [],
      to: save.property.name,
    };

    await carryViews(scope, (views) => viewsRenamed(views, rename));
    await carryAutomations(scope, (rules) => automationsRenamed(rules, rename));
    await rewriteFiles(scope, saved.rewrite, write);
  }

  return { seq };
};

/** Removes a property's definition, its value from every file, and what views and automations say of it. */
export const removeProperty = async (scope: WriteScope, name: string, write: WriteFields) => {
  const before = await propertyDefs(scope.tx, scope.accountId);
  const removed = propertyRemoved(before, name);

  if (removed === null) {
    return { seq: await scope.seq() };
  }

  const { seq } = await keepDefs(scope, before, removed.defs);
  await carryViews(scope, (views) => viewsWithoutProperty(views, removed.rewrite.name));
  await carryAutomations(scope, (rules) => automationsWithoutProperty(rules, removed.rewrite.name));
  await rewriteFiles(scope, removed.rewrite, write);

  return { seq };
};
