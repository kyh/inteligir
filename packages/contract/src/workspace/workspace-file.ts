import { z } from "zod";

import { FILE_KINDS } from "../files/file-kind.ts";
import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import { isWebUrl } from "../files/file-url.ts";
import { canonicalJson } from "./canonical-json.ts";
import { utf8ByteLength } from "../bytes.ts";
import type { JsonValue } from "./canonical-json.ts";

export const SHA256_HEX_RE = /^[0-9a-f]{64}$/u;
export const shaSchema = z.string().regex(SHA256_HEX_RE);

export const instant = z.number().int().nonnegative();

const jsonBytes = (value: JsonValue) => utf8ByteLength(canonicalJson(value));

const text = z.string().min(1).max(FILE_FIELD_CAPS.line);

export const propertyKeySchema = text.refine((key) => key !== "__proto__", {
  error: "is no property's key",
});

const listOf = (entry: z.ZodString) =>
  z
    .array(entry)
    .max(FILE_FIELD_CAPS.listEntries)
    .refine((list) => jsonBytes(list) <= FILE_FIELD_CAPS.listBytes, {
      error: `holds more than ${String(FILE_FIELD_CAPS.listBytes)} bytes`,
    });

const fileNameSchema = text.refine(
  (name) => !/[/\\\0]/u.test(name) && name !== "." && name !== "..",
  { error: "is not a file name" },
);

const properties = z
  .record(propertyKeySchema, z.json())
  .refine((value) => jsonBytes(value) <= FILE_FIELD_CAPS.propertiesBytes, {
    error: `holds more than ${String(FILE_FIELD_CAPS.propertiesBytes)} bytes of properties`,
  });

export const LIST_PROPERTIES_MAX = 50;
const LIST_OPTIONS_MAX = 100;

const optionNameSchema = z.string().trim().min(1).max(200);

const listPropertySchema = z.discriminatedUnion("type", [
  z.strictObject({ name: propertyKeySchema, type: z.literal("text") }),
  z.strictObject({ name: propertyKeySchema, type: z.literal("url") }),
  z.strictObject({
    name: propertyKeySchema,
    options: z.array(z.strictObject({ name: optionNameSchema })).max(LIST_OPTIONS_MAX),
    type: z.literal("select"),
  }),
]);

const namedOnce = (names: readonly string[]) =>
  new Set(names.map((name) => name.toLowerCase())).size === names.length;

export const listSettingsSchema = z
  .strictObject({
    groupBy: propertyKeySchema.nullable(),
    properties: z.array(listPropertySchema).max(LIST_PROPERTIES_MAX),
  })
  .refine((list) => namedOnce(list.properties.map(({ name }) => name)), {
    error: "names a property twice",
  })
  .refine(
    (list) =>
      list.properties.every(
        (property) =>
          property.type !== "select" || namedOnce(property.options.map(({ name }) => name)),
      ),
    { error: "names an option twice" },
  )
  .refine(
    (list) =>
      list.groupBy === null ||
      list.properties.some(({ name, type }) => name === list.groupBy && type === "select"),
    { error: "groups by no select property" },
  );

export type ListSettings = z.infer<typeof listSettingsSchema>;

const readingErrorSchema = text;

const reading = z.discriminatedUnion("state", [
  z.object({ state: z.literal("none") }),
  z.object({ at: instant.nullable(), state: z.literal("pending") }),
  z.object({ at: instant, state: z.literal("read") }),
  z.object({ at: instant.nullable(), error: readingErrorSchema, state: z.literal("failed") }),
]);

export const workspaceFileFieldsSchema = z.strictObject({
  aliases: listOf(text),
  author: text.nullable(),
  coverSha: shaSchema.nullable(),
  deletedAt: instant.nullable(),
  description: z.string().min(1).max(FILE_FIELD_CAPS.description).nullable(),
  parentId: z.uuid().nullable(),
  kind: z.enum(FILE_KINDS),
  lang: text.nullable(),
  list: listSettingsSchema.nullable(),
  originalName: fileNameSchema.nullable(),
  originalSha: shaSchema.nullable(),
  ownerId: z.uuid().nullable(),
  pinnedAt: instant.nullable(),
  properties,
  published: text.nullable(),
  reading,
  savedAt: instant,
  site: text.nullable(),
  title: z.string().max(FILE_FIELD_CAPS.line),
  url: z
    .string()
    .max(FILE_FIELD_CAPS.url)
    .refine(isWebUrl, { error: "is not a web address" })
    .nullable(),
});

export type WorkspaceFileFields = z.infer<typeof workspaceFileFieldsSchema>;

export const importedFieldsSchema = workspaceFileFieldsSchema.omit({
  deletedAt: true,
  ownerId: true,
  parentId: true,
});

export type ImportedFields = z.infer<typeof importedFieldsSchema>;

export type PropertyValue = WorkspaceFileFields["properties"][string];
