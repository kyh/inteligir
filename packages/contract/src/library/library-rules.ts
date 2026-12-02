import { z } from "zod";

import { canHoldKind, isContainerKind } from "../items/item-kind.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import { isTagName } from "../knowledge/tag-grammar.ts";
import { lineOf, withTags } from "./cell-rules.ts";
import type { ParentReader } from "./cell-rules.ts";
import type { LibraryItemFields } from "./library-item.ts";
import { onSite, siteSchema } from "./listing-filter.ts";
import { compareText } from "./order-key.ts";

const RULES_MAX = 100;

const ruleTagSchema = z.string().max(ITEM_FIELD_CAPS.line).refine(isTagName, {
  error: "is not a tag name",
});

export const libraryRuleSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    id: z.uuid(),
    kind: z.literal("site"),
    parentId: z.uuid(),
    site: siteSchema,
  }),
  z.strictObject({
    id: z.uuid(),
    kind: z.literal("tag"),
    parentId: z.uuid(),
    tag: ruleTagSchema,
  }),
]);

export type LibraryRule = z.infer<typeof libraryRuleSchema>;

export const libraryRulesSchema = z.array(libraryRuleSchema).max(RULES_MAX);

const ruleOrder = (rule: LibraryRule) => (rule.kind === "site" ? rule.site : `#${rule.tag}`);

const byOrder = (a: LibraryRule, b: LibraryRule) =>
  compareText(ruleOrder(a), ruleOrder(b)) || compareText(a.id, b.id);

export const rulesWith = (rules: readonly LibraryRule[], rule: LibraryRule) => {
  const kept = rules.filter(({ id }) => id !== rule.id);

  return kept.length >= RULES_MAX ? null : [...kept, rule].toSorted(byOrder);
};

export const rulesWithout = (rules: readonly LibraryRule[], id: string) =>
  rules.filter((rule) => rule.id !== id);

const siteParent = (
  fields: LibraryItemFields,
  rules: readonly LibraryRule[],
  reader: ParentReader,
) => {
  const fits = rules
    .flatMap((rule) => (rule.kind === "site" && onSite(fields.url, rule.site) ? [rule] : []))
    .filter((rule) => {
      const parent = reader.item(rule.parentId);

      return parent !== null && parent.deletedAt === null && canHoldKind(parent.kind, fields.kind);
    })
    .toSorted((a, b) => b.site.length - a.site.length || byOrder(a, b));

  return fits[0]?.parentId ?? null;
};

export const folderTags = (
  rules: readonly LibraryRule[],
  reader: ParentReader,
  parentId: string,
) => {
  const line = lineOf(reader, parentId);

  return rules.flatMap((rule) =>
    rule.kind === "tag" && line.has(rule.parentId) ? [rule.tag] : [],
  );
};

export const ruledFields = (
  fields: LibraryItemFields,
  before: LibraryItemFields | null,
  rules: readonly LibraryRule[],
  reader: ParentReader,
) => {
  if (rules.length === 0 || isContainerKind(fields.kind) || fields.deletedAt !== null) {
    return fields;
  }

  const parentId =
    before === null && fields.parentId === null
      ? siteParent(fields, rules, reader)
      : fields.parentId;

  if (parentId === null || parentId === (before?.parentId ?? null)) {
    return fields;
  }

  return {
    ...fields,
    parentId,
    tags: withTags(fields.tags, folderTags(rules, reader, parentId)).slice(
      0,
      ITEM_FIELD_CAPS.listEntries,
    ),
  } satisfies LibraryItemFields;
};
