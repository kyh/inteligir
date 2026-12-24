import { z } from "zod";

import { sameJson } from "./canonical-json.ts";
import type { JsonValue } from "./canonical-json.ts";
import { sameName, withRenamedOptions } from "./properties.ts";
import type { PropertyRename } from "./properties.ts";
import { propertyKeySchema } from "./workspace-file.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";

/**
 * An automation (docs/adr/0037): when a file's property changes, set other properties or move
 * the file. Rules run in the same write as the change, once: what they write never starts
 * another rule, so two rules can't chase each other.
 */

const AUTOMATIONS_MAX = 100;
const SETS_MAX = 20;

const automationSetSchema = z.strictObject({
  property: propertyKeySchema,
  // Absent clears the property.
  value: z.json().optional(),
});

const automationFields = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(100),
  // Only files directly in this folder; null for files anywhere.
  folderId: z.uuid().nullable(),
  when: z.strictObject({
    property: propertyKeySchema,
    // Absent: any new value. A list value matches when it holds this.
    is: z.json().optional(),
  }),
  set: z.array(automationSetSchema).max(SETS_MAX),
  moveTo: z.uuid().nullable(),
  paused: z.boolean(),
});

const DOES_SOMETHING = {
  check: (rule: { readonly set: readonly unknown[]; readonly moveTo: string | null }) =>
    rule.set.length > 0 || rule.moveTo !== null,
  error: "sets nothing and moves nothing",
};

const automationSchema = automationFields.refine(DOES_SOMETHING.check, {
  error: DOES_SOMETHING.error,
});

/** An automation to save: without an id it's a new one. */
export const automationSaveSchema = automationFields
  .extend({ id: automationFields.shape.id.optional() })
  .refine(DOES_SOMETHING.check, { error: DOES_SOMETHING.error });

export type Automation = z.infer<typeof automationSchema>;

export const automationsSchema = z.array(automationSchema).max(AUTOMATIONS_MAX);

const valueOf = (fields: WorkspaceFileFields, key: string) => {
  const value: JsonValue | undefined = Object.hasOwn(fields.properties, key)
    ? fields.properties[key]
    : undefined;

  return value;
};

const matches = (value: JsonValue | undefined, is: JsonValue | undefined) => {
  if (value === undefined || value === null) {
    return false;
  }

  if (is === undefined) {
    return true;
  }

  const list = z.array(z.json()).safeParse(value);

  return list.success && !Array.isArray(is)
    ? list.data.some((entry) => sameJson(entry, is))
    : sameJson(value, is);
};

const fires = (rule: Automation, before: WorkspaceFileFields, after: WorkspaceFileFields) => {
  if (rule.paused || (rule.folderId !== null && after.parentId !== rule.folderId)) {
    return false;
  }

  const was = valueOf(before, rule.when.property);
  const now = valueOf(after, rule.when.property);

  return !sameJson(was ?? null, now ?? null) && matches(now, rule.when.is);
};

const applied = (fields: WorkspaceFileFields, rule: Automation) => {
  const cleared = new Set(
    rule.set.flatMap(({ property, value }) => (value === undefined ? [property] : [])),
  );

  const written = rule.set.flatMap(({ property, value }) =>
    value === undefined ? [] : [[property, value] as const],
  );

  const next: WorkspaceFileFields = {
    ...fields,
    parentId: rule.moveTo ?? fields.parentId,
    properties: Object.fromEntries([
      ...Object.entries(fields.properties).filter(([name]) => !cleared.has(name)),
      ...written,
    ]),
  };

  return next;
};

/**
 * The fields after every rule a change fires, in order, or null when none fires. Deleted files,
 * attachments and files no property changed on never fire. `canMoveTo` says whether a rule's
 * folder still takes files; a rule pointing at a gone folder only sets.
 */
export const automated = (
  rules: readonly Automation[],
  before: WorkspaceFileFields,
  after: WorkspaceFileFields,
  canMoveTo: (folderId: string) => boolean,
) => {
  if (
    after.deletedAt !== null ||
    after.ownerId !== null ||
    sameJson(before.properties, after.properties)
  ) {
    return null;
  }

  const fired = rules.filter((rule) => fires(rule, before, after));

  if (fired.length === 0) {
    return null;
  }

  let next = after;

  for (const rule of fired) {
    next = applied(
      next,
      rule.moveTo === null || canMoveTo(rule.moveTo) ? rule : { ...rule, moveTo: null },
    );
  }

  return sameJson(next, after) ? null : next;
};

export const automationsWith = (rules: readonly Automation[], rule: Automation) =>
  rules.some(({ id }) => id === rule.id)
    ? rules.map((held) => (held.id === rule.id ? rule : held))
    : [...rules, rule];

/** The automations after a property is renamed, and its options with it: each names it as it is now. */
export const automationsRenamed = (
  rules: readonly Automation[],
  { from, to, options }: PropertyRename,
) => {
  const named = (name: string) => (sameName(name, from) ? to : name);

  const carried = (name: string, value: JsonValue) =>
    sameName(name, from) ? withRenamedOptions(value, options) : value;

  const changeIn = ({ property, value }: Automation["set"][number]) =>
    value === undefined
      ? { property: named(property) }
      : { property: named(property), value: carried(property, value) };

  const triggerIn = ({ is, property }: Automation["when"]) =>
    is === undefined
      ? { property: named(property) }
      : { is: carried(property, is), property: named(property) };

  return automationsSchema.parse(
    rules.map((rule) => ({
      ...rule,
      set: rule.set.map(changeIn),
      when: triggerIn(rule.when),
    })),
  );
};

/**
 * The automations after a property is deleted, none setting it, which would bring it back. One
 * that waits on it, or has nothing left to do, goes with it.
 */
export const automationsWithoutProperty = (rules: readonly Automation[], name: string) =>
  rules.flatMap((rule) => {
    const set = rule.set.filter(({ property }) => !sameName(property, name));
    const kept = { ...rule, set } satisfies Automation;

    return sameName(rule.when.property, name) || !DOES_SOMETHING.check(kept) ? [] : [kept];
  });

export const automationsWithout = (rules: readonly Automation[], id: string) =>
  rules.filter((rule) => rule.id !== id);
