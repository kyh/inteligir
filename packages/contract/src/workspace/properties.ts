import { z } from "zod";

import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import { isWebUrl } from "../files/file-url.ts";
import type { JsonValue } from "./canonical-json.ts";
import { propertyKeySchema } from "./workspace-file.ts";
import type { PropertyValue } from "./workspace-file.ts";

/**
 * A property name has one type across the workspace (docs/adr/0008): `Status` is a status
 * everywhere, and its options belong to the name, not to a folder. Values live on each file;
 * these definitions say what a value of each name may be.
 */

export const PROPERTY_TYPES = [
  "text",
  "number",
  "select",
  "multi_select",
  "status",
  "date",
  "checkbox",
  "url",
  "email",
  "phone",
  "files",
  "relation",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

const OPTION_COLORS = [
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
] as const;

const STATUS_GROUPS = ["todo", "doing", "done"] as const;

const PROPERTY_DEFS_MAX = 200;
const OPTIONS_MAX = 200;

const optionNameSchema = z.string().trim().min(1).max(200);
const colorSchema = z.enum(OPTION_COLORS);

const optionSchema = z.strictObject({ color: colorSchema, name: optionNameSchema });

const statusOptionSchema = optionSchema.extend({ group: z.enum(STATUS_GROUPS) });

const namedOnce = (names: readonly string[]) =>
  new Set(names.map((name) => name.toLowerCase())).size === names.length;

const optionsOf = <T extends z.ZodType<{ readonly name: string }>>(option: T) =>
  z
    .array(option)
    .max(OPTIONS_MAX)
    .refine((options) => namedOnce(options.map(({ name }) => name)), {
      error: "names an option twice",
    });

const NUMBER_FORMATS = ["number", "percent", "dollar", "euro", "pound", "yen"] as const;

export const AUTOFILL_PROMPT_MAX = 2000;

/**
 * A property the workspace fills itself (docs/adr/0038): a model reads each new or changed file
 * and writes a value while the file has none. Only text and option properties fill.
 */
const autofillSchema = z.strictObject({
  // Only files directly in this folder; null for every file.
  folderId: z.uuid().nullable(),
  prompt: z.string().trim().min(1).max(AUTOFILL_PROMPT_MAX),
});

export const propertyDefSchema = z.discriminatedUnion("type", [
  z.strictObject({
    autofill: autofillSchema.optional(),
    name: propertyKeySchema,
    type: z.literal("text"),
  }),
  z.strictObject({
    format: z.enum(NUMBER_FORMATS),
    name: propertyKeySchema,
    type: z.literal("number"),
  }),
  z.strictObject({
    autofill: autofillSchema.optional(),
    name: propertyKeySchema,
    options: optionsOf(optionSchema),
    type: z.literal("select"),
  }),
  z.strictObject({
    autofill: autofillSchema.optional(),
    name: propertyKeySchema,
    options: optionsOf(optionSchema),
    type: z.literal("multi_select"),
  }),
  z.strictObject({
    name: propertyKeySchema,
    options: optionsOf(statusOptionSchema),
    type: z.literal("status"),
  }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("date") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("checkbox") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("url") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("email") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("phone") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("files") }),
  // Which folder its picker offers files from; null offers every file.
  z.strictObject({
    folderId: z.uuid().nullable(),
    name: propertyKeySchema,
    type: z.literal("relation"),
  }),
]);

export type PropertyDef = z.infer<typeof propertyDefSchema>;

type PropertyOption = z.infer<typeof optionSchema>;

export const propertyDefsSchema = z
  .array(propertyDefSchema)
  .max(PROPERTY_DEFS_MAX)
  .refine((defs) => namedOnce(defs.map(({ name }) => name)), { error: "names a property twice" });

// A day ("2026-12-19") or a moment on it ("2026-12-19T09:30"), in the person's own time: one
// person's workspace needs no time zones.
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/u;
const MOMENT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u;

const dayOrMoment = z
  .string()
  .refine((value) => DAY_RE.test(value) || MOMENT_RE.test(value), { error: "is not a date" });

const dateValueSchema = z.strictObject({ end: dayOrMoment.nullable(), start: dayOrMoment });

type DateValue = z.infer<typeof dateValueSchema>;

// A text's size is held by the cap on all of a file's properties together.
const textValue = z.string();
const optionValue = optionNameSchema;
const EMAIL_RE = /^[^\s@]+@[^\s@]+$/u;

const valueSchemas = {
  checkbox: z.boolean(),
  date: dateValueSchema,
  email: z.string().max(FILE_FIELD_CAPS.line).regex(EMAIL_RE),
  files: z.array(z.uuid()).max(FILE_FIELD_CAPS.listEntries),
  relation: z.array(z.uuid()).max(FILE_FIELD_CAPS.listEntries),
  multi_select: z.array(optionValue).max(OPTIONS_MAX),
  number: z.number(),
  phone: z.string().trim().min(1).max(100),
  select: optionValue,
  status: optionValue,
  text: textValue,
  url: z.string().max(FILE_FIELD_CAPS.url).refine(isWebUrl, { error: "is not a web address" }),
} satisfies Record<PropertyType, z.ZodType>;

export const defNamed = (defs: readonly PropertyDef[], name: string) =>
  defs.find((def) => def.name.toLowerCase() === name.toLowerCase()) ?? null;

const NUMERIC = z.coerce.number();

const BOOLEAN_WORDS = new Map([
  ["true", true],
  ["yes", true],
  ["false", false],
  ["no", false],
]);

const asText = (value: JsonValue) => {
  if (value === null) {
    return null;
  }

  const parsed = z.union([z.string(), z.number(), z.boolean()]).safeParse(value);

  return parsed.success ? String(parsed.data) : null;
};

const asOptions = (value: JsonValue) => {
  const list = z.array(z.union([z.string(), z.number()])).safeParse(value);

  if (list.success) {
    return list.data.map(String);
  }

  const one = asText(value);

  return one === null ? null : [one];
};

const asDate = (value: JsonValue) => {
  const held = dateValueSchema.safeParse(value);

  if (held.success) {
    return held.data;
  }

  const text = asText(value)?.trim() ?? "";
  const day = text.slice(0, 10);

  if (DAY_RE.test(day)) {
    const moment = text.slice(0, 16).replace(" ", "T");

    return { end: null, start: MOMENT_RE.test(moment) ? moment : day } satisfies DateValue;
  }

  return null;
};

const firstOption = (value: JsonValue) => asOptions(value)?.[0] ?? null;

const trimmedText = (value: JsonValue) => asText(value)?.trim() ?? null;

const READERS = {
  checkbox: (value) => BOOLEAN_WORDS.get(asText(value)?.trim().toLowerCase() ?? "") ?? null,
  date: asDate,
  email: trimmedText,
  files: () => null,
  relation: asOptions,
  multi_select: asOptions,
  number: (value) => NUMERIC.safeParse(asText(value) ?? Number.NaN).data ?? null,
  phone: trimmedText,
  select: firstOption,
  status: firstOption,
  text: trimmedText,
  url: trimmedText,
} satisfies Record<PropertyType, (value: JsonValue) => JsonValue>;

/**
 * A value read as a property's type: a number written as text reads as the number, a day as a
 * date, one option as a list of one. Null when it can't be read as that type.
 */
export const coerceValue = (type: PropertyType, value: JsonValue) => {
  const exact = valueSchemas[type].safeParse(value);

  if (exact.success) {
    return exact.data;
  }

  const checked = valueSchemas[type].safeParse(READERS[type](value));

  return checked.success ? checked.data : null;
};

/** The type a name takes from the first value written to it, when nothing has typed it yet. */
export const inferredType = (value: JsonValue) => {
  if (z.boolean().safeParse(value).success) {
    return "checkbox" satisfies PropertyType;
  }

  if (z.number().safeParse(value).success) {
    return "number" satisfies PropertyType;
  }

  if (z.array(z.string()).safeParse(value).success) {
    return "multi_select" satisfies PropertyType;
  }

  if (dateValueSchema.safeParse(value).success || DAY_RE.test(asText(value) ?? "")) {
    return "date" satisfies PropertyType;
  }

  const text = asText(value) ?? "";

  if (isWebUrl(text)) {
    return "url" satisfies PropertyType;
  }

  return "text" satisfies PropertyType;
};

const DEFAULT_COLORS: readonly PropertyOption["color"][] = OPTION_COLORS;

const colorFor = (index: number) => DEFAULT_COLORS[index % DEFAULT_COLORS.length] ?? "gray";

const STATUS_DEFAULTS = [
  { color: "gray", group: "todo", name: "Not started" },
  { color: "blue", group: "doing", name: "In progress" },
  { color: "green", group: "done", name: "Done" },
] as const satisfies readonly z.infer<typeof statusOptionSchema>[];

/** A fresh definition of a type, with the options its first values name. */
export const newDef = (name: string, type: PropertyType) => {
  switch (type) {
    case "number": {
      return { format: "number", name, type } satisfies PropertyDef;
    }

    case "select":
    case "multi_select": {
      return { name, options: [], type } satisfies PropertyDef;
    }

    case "status": {
      return { name, options: [...STATUS_DEFAULTS], type } satisfies PropertyDef;
    }

    case "text":
    case "date":
    case "checkbox":
    case "url":
    case "email":
    case "phone":
    case "files": {
      return { name, type } satisfies PropertyDef;
    }

    case "relation": {
      return { folderId: null, name, type } satisfies PropertyDef;
    }

    default: {
      throw new Error(`unexpected ${String(type satisfies never)}`);
    }
  }
};

const optionNamesIn = (value: JsonValue) => {
  const one = z.string().safeParse(value);

  return one.success ? [one.data] : (z.array(z.string()).safeParse(value).data ?? []);
};

/** The definition with every option a value names, new ones new ones added at the end. */
export const withOptionsOf = (def: PropertyDef, value: JsonValue) => {
  if (def.type !== "select" && def.type !== "multi_select" && def.type !== "status") {
    return def;
  }

  const held = new Set(def.options.map(({ name }) => name.toLowerCase()));
  const added = [...new Set(optionNamesIn(value))].filter((name) => !held.has(name.toLowerCase()));

  if (added.length === 0) {
    return def;
  }

  if (def.type === "status") {
    return {
      ...def,
      options: [
        ...def.options,
        ...added.map((name, index) => ({
          color: colorFor(def.options.length + index),
          group: "todo" as const,
          name,
        })),
      ],
    } satisfies PropertyDef;
  }

  return {
    ...def,
    options: [
      ...def.options,
      ...added.map((name, index) => ({ color: colorFor(def.options.length + index), name })),
    ],
  } satisfies PropertyDef;
};

type Typed =
  | {
      readonly kind: "typed";
      readonly properties: Record<string, PropertyValue>;
      readonly defs: readonly PropertyDef[];
    }
  | { readonly kind: "refused"; readonly name: string; readonly type: PropertyType };

/**
 * A file's properties as the workspace keeps them: each value read as its name's type, a name
 * nothing typed yet typed by its first value, and options a value names added to the name.
 * Refused when a value can't be read as its name's type.
 */
export const typeProperties = (
  defs: readonly PropertyDef[],
  properties: Readonly<Record<string, JsonValue>>,
) => {
  let next: PropertyDef[] = [...defs];
  const typed: Record<string, PropertyValue> = {};

  for (const [name, value] of Object.entries(properties)) {
    if (value === null) {
      continue;
    }

    const held = defNamed(next, name);
    const def = held ?? newDef(name, inferredType(value));

    if (held === null) {
      next.push(def);
    }

    const read = coerceValue(def.type, value);

    if (read === null) {
      return { kind: "refused", name: def.name, type: def.type } satisfies Typed;
    }

    const widened = withOptionsOf(def, read);

    if (widened !== def) {
      next = next.map((each) => (each === def ? widened : each));
    }

    typed[def.name] = read;
  }

  return { defs: next, kind: "typed", properties: typed } satisfies Typed;
};

const PROPERTY_TYPE_WORDS = {
  checkbox: "a checkbox",
  date: "a date",
  email: "an email",
  files: "a file list",
  relation: "a relation",
  multi_select: "a multi-select",
  number: "a number",
  phone: "a phone",
  select: "a select",
  status: "a status",
  text: "a text",
  url: "a link",
} satisfies Record<PropertyType, string>;

export const wrongTypeMessage = (name: string, type: PropertyType) =>
  `“${name}” is ${PROPERTY_TYPE_WORDS[type]} property, and that value isn't one.`;

type Properties = Readonly<Record<string, JsonValue>>;

export const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const holdsProperty = (properties: Properties, name: string) =>
  Object.keys(properties).some((key) => sameName(key, name));

const without = (properties: Properties, name: string) =>
  Object.fromEntries(Object.entries(properties).filter(([key]) => !sameName(key, name)));

const valueOf = (properties: Properties, name: string) =>
  Object.entries(properties).find(([key]) => sameName(key, name))?.[1] ?? null;

export interface OptionRename {
  readonly from: string;
  readonly to: string;
}

/** A property's old name and its new one (the same when only its options changed names). */
export interface PropertyRename {
  readonly from: string;
  readonly to: string;
  readonly options: readonly OptionRename[];
}

export const renamedOption = (renames: readonly OptionRename[], option: string) =>
  renames.find(({ from }) => sameName(from, option))?.to ?? option;

export const withRenamedOptions = (value: JsonValue, renames: readonly OptionRename[]) => {
  const one = z.string().safeParse(value);

  if (one.success) {
    return renamedOption(renames, one.data);
  }

  const many = z.array(z.string()).safeParse(value);

  return many.success ? many.data.map((option) => renamedOption(renames, option)) : value;
};

const optionNames = (def: PropertyDef) =>
  "options" in def ? new Set(def.options.map(({ name }) => name.toLowerCase())) : null;

/** A value carried into a changed definition: renamed options follow, removed ones drop out. */
const carried = (def: PropertyDef, value: JsonValue, renames: readonly OptionRename[]) => {
  const read = coerceValue(def.type, withRenamedOptions(value, renames));
  const held = optionNames(def);

  if (read === null || held === null) {
    return read;
  }

  const many = z.array(z.string()).safeParse(read);

  if (many.success) {
    const kept = many.data.filter((option) => held.has(option.toLowerCase()));

    return kept.length === 0 ? null : kept;
  }

  const one = z.string().safeParse(read);

  return one.success && held.has(one.data.toLowerCase()) ? one.data : null;
};

export interface PropertySave {
  readonly name: string;
  readonly property: PropertyDef;
  readonly renamedOptions?: readonly OptionRename[] | undefined;
}

type Rewrite = (properties: Properties) => Record<string, PropertyValue>;

type Saved =
  | { readonly kind: "refused"; readonly reason: "conflict" | "too-large" }
  | {
      readonly kind: "saved";
      readonly defs: readonly PropertyDef[];
      // The name files hold now, and how each file's properties change; null when none do.
      readonly rewrite: { readonly name: string; readonly next: Rewrite } | null;
    };

/**
 * Adds a property or changes one: a new name renames it on every file, a new type converts each
 * value (values that can't be read as the new type are cleared), and renamed or removed options
 * follow on every file that names them.
 */
export const propertySaved = (defs: readonly PropertyDef[], save: PropertySave) => {
  const held = defNamed(defs, save.name);
  const taken = defNamed(defs, save.property.name);

  if (taken !== null && taken !== held) {
    return { kind: "refused", reason: "conflict" } satisfies Saved;
  }

  const checked = propertyDefsSchema.safeParse(
    held === null
      ? [...defs, save.property]
      : defs.map((def) => (def === held ? save.property : def)),
  );

  if (!checked.success) {
    return { kind: "refused", reason: "too-large" } satisfies Saved;
  }

  if (held === null || JSON.stringify(held) === JSON.stringify(save.property)) {
    return { defs: checked.data, kind: "saved", rewrite: null } satisfies Saved;
  }

  const renames = save.renamedOptions ?? [];
  const { property } = save;

  return {
    defs: checked.data,
    kind: "saved",
    rewrite: {
      name: held.name,
      next: (properties) => {
        const value = carried(property, valueOf(properties, held.name), renames);
        const rest = without(properties, held.name);

        return z
          .record(z.string(), z.json())
          .parse(value === null ? rest : { ...rest, [property.name]: value });
      },
    },
  } satisfies Saved;
};

/** The definitions without a property, and each file's properties without its value. */
export const propertyRemoved = (defs: readonly PropertyDef[], name: string) => {
  const held = defNamed(defs, name);

  if (held === null) {
    return null;
  }

  return {
    defs: defs.filter((def) => def !== held),
    rewrite: {
      name: held.name,
      next: ((properties) =>
        z.record(z.string(), z.json()).parse(without(properties, held.name))) satisfies Rewrite,
    },
  };
};

// A new type keeps the options it can: a select turned status keeps its names and colours.
export const retypedDef = (def: PropertyDef, type: PropertyType) => {
  const options = "options" in def ? def.options.map(({ color, name }) => ({ color, name })) : [];

  if (options.length === 0) {
    return newDef(def.name, type);
  }

  if (type === "status") {
    return {
      name: def.name,
      options: options.map((option) => ({ ...option, group: "todo" as const })),
      type,
    } satisfies PropertyDef;
  }

  return type === "select" || type === "multi_select"
    ? ({ name: def.name, options, type } satisfies PropertyDef)
    : newDef(def.name, type);
};
