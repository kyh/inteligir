import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { z } from "zod";

/** A property the model is asked to fill, as it reads in the prompt. */
export interface Wanted {
  readonly name: string;
  readonly type: "text" | "select" | "multi_select";
  readonly prompt: string;
  readonly options: readonly string[];
}

const TEXT_MAX = 2000;

const emptyValue = z.union([z.null(), z.literal(""), z.array(z.json()).length(0)]);

const isEmpty = (fields: WorkspaceFileFields, name: string) =>
  !Object.hasOwn(fields.properties, name) || emptyValue.safeParse(fields.properties[name]).success;

/** The autofill properties a file takes and has no value for yet. */
export const wantedFor = (defs: readonly PropertyDef[], fields: WorkspaceFileFields) =>
  defs.flatMap((def) => {
    if (
      !(def.type === "text" || def.type === "select" || def.type === "multi_select") ||
      def.autofill === undefined ||
      (def.autofill.folderId !== null && def.autofill.folderId !== fields.parentId) ||
      !isEmpty(fields, def.name)
    ) {
      return [];
    }

    const wanted: Wanted = {
      name: def.name,
      options: def.type === "text" ? [] : def.options.map((option) => option.name),
      prompt: def.autofill.prompt,
      type: def.type,
    };

    return [wanted];
  });

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** What the model said for one property. */
export type AnswerValue = string | readonly string[] | null;

const optionNamed = (options: readonly string[], name: string) =>
  options.find((option) => sameName(option, name.trim()));

const valueFor = (wanted: Wanted, said: AnswerValue | undefined) => {
  if (said === undefined || said === null) {
    return null;
  }

  const listed = z.array(z.string()).safeParse(said);
  const many = listed.success ? listed.data : [z.string().parse(said)];

  if (wanted.type === "text") {
    const text = many.join(", ").replaceAll(/\s+/gu, " ").trim().slice(0, TEXT_MAX);

    return text === "" ? null : text;
  }

  // A model may only pick options the property has: new ones would be its invention.
  const picked = [
    ...new Set(many.flatMap((name) => optionNamed(wanted.options, name) ?? [])),
  ].slice(0, FILE_FIELD_CAPS.listEntries);

  if (wanted.type === "select") {
    return picked[0] ?? null;
  }

  return picked.length === 0 ? null : picked;
};

/** The model's answer read as values for the wanted properties; what doesn't read is dropped. */
export const valuesFrom = (wanted: readonly Wanted[], answer: ReadonlyMap<string, AnswerValue>) =>
  new Map(
    wanted.flatMap((each) => {
      const value = valueFor(each, answer.get(each.name));

      return value === null ? [] : [[each.name, value] as const];
    }),
  );

export const stillEmpty = isEmpty;
