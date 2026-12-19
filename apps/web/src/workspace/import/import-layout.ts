import { docStem } from "@repo/contract/knowledge/doc-file";
import { basenamePath, dirnamePath, extnamePath } from "@repo/contract/knowledge/folder-path";
import type { PropertyValue } from "@repo/contract/workspace/workspace-file";
import { propertyKeySchema } from "@repo/contract/workspace/workspace-file";
import Papa from "papaparse";
import { z } from "zod";

export const TAGS_PROPERTY = "Tags";

const TAG_KEYS = new Set(["tags", "tag"]);

export const dirsOf = (paths: readonly string[]) => {
  const dirs = new Set<string>();

  for (const path of paths) {
    for (let dir = dirnamePath(path); dir !== "" && !dirs.has(dir); dir = dirnamePath(dir)) {
      dirs.add(dir);
    }
  }

  return dirs satisfies ReadonlySet<string>;
};

/**
 * The folder whose note a Markdown file is: `Trips/Trips.md` inside its folder, as exports of
 * this workspace and folder-note vaults write it, or `Trips.md` beside a `Trips/` folder, as
 * page exports write a page with pages under it.
 */
export const folderNoteOf = (path: string, dirs: ReadonlySet<string>) => {
  const dir = dirnamePath(path);
  const stem = docStem(path);
  const beside = dir === "" ? stem : `${dir}/${stem}`;

  if (dirs.has(beside)) {
    return beside;
  }

  return dir !== "" && basenamePath(dir) === stem ? dir : null;
};

export const isCsvPath = (path: string) => extnamePath(path).toLowerCase() === ".csv";

export const csvTable = (text: string) => {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });

  if (parsed.errors.some((error) => error.code === "MissingQuotes")) {
    return null;
  }

  const [header, ...rows] = parsed.data;

  return header === undefined || header.length === 0
    ? null
    : { header: header.map((name) => name.trim()), rows };
};

export type CsvTable = NonNullable<ReturnType<typeof csvTable>>;

const listSchema = z.array(z.string());

const tagsOf = (value: PropertyValue) => {
  const list = listSchema.safeParse(value);
  const text = z.string().safeParse(value);
  let entries: readonly string[] = [];

  if (list.success) {
    entries = list.data;
  } else if (text.success) {
    entries = text.data.split(",");
  }

  return entries.map((entry) => entry.trim().replace(/^#/u, "")).filter((entry) => entry !== "");
};

/** Imported tags join one Tags multi-select, whatever the source called them. */
export const withTags = (properties: Readonly<Record<string, PropertyValue>>) => {
  const tags = Object.entries(properties).flatMap(([key, value]) =>
    TAG_KEYS.has(key.toLowerCase()) ? tagsOf(value) : [],
  );

  const rest = Object.entries(properties).filter(([key]) => !TAG_KEYS.has(key.toLowerCase()));

  return Object.fromEntries(
    tags.length === 0 ? rest : [...rest, [TAGS_PROPERTY, [...new Set(tags)]]],
  ) satisfies Record<string, PropertyValue>;
};

/** A row's title is its first column; every other filled column is a property. */
export const csvRow = (table: CsvTable, row: readonly string[]) => {
  const properties = table.header.flatMap((name, index) => {
    const value = (row[index] ?? "").trim();

    return index === 0 || value === "" || !propertyKeySchema.safeParse(name).success
      ? []
      : [[name, value] as const];
  });

  return {
    properties: withTags(Object.fromEntries(properties)),
    title: (row[0] ?? "").trim(),
  };
};

const PROPERTY_LINE = /^(?<key>[^:]+): /u;

/**
 * A database row exported as a page repeats its properties as `Key: Value` lines under its
 * heading; the properties land as properties, so those lines go.
 */
export const withoutPropertyLines = (text: string, keys: ReadonlySet<string>) => {
  const lines = text.split("\n");
  const heading = lines.findIndex((line) => line.startsWith("# "));
  let start = heading + 1;

  while (lines[start]?.trim() === "") {
    start += 1;
  }

  let end = start;

  while (keys.has(PROPERTY_LINE.exec(lines[end] ?? "")?.groups?.key ?? "")) {
    end += 1;
  }

  return heading === -1 || end === start
    ? text
    : [...lines.slice(0, start), ...lines.slice(end)].join("\n");
};
