import type { Reading } from "@repo/contract/library/item-reading";
import { KIND_LABELS } from "@repo/client/library-labels";
import { isUrlKind } from "@repo/contract/items/item-kind";
import { urlHost } from "@repo/contract/items/item-url";
import { relativeTimeLabel } from "../relative-time.ts";
import type { ListedItem } from "@repo/client/library-queries";

export const coverOf = (row: ListedItem) =>
  row.fields.coverSha ?? (row.fields.kind === "image" ? row.fields.originalSha : null);

export const isUrlItem = (fields: Pick<ListedItem["fields"], "kind" | "url">) =>
  fields.url !== null && isUrlKind(fields.kind);

export const readsFileText = (
  fields: Pick<ListedItem["fields"], "deletedAt" | "kind" | "originalSha" | "url">,
) =>
  (fields.kind === "pdf" || fields.kind === "image") &&
  fields.url === null &&
  fields.originalSha !== null &&
  fields.deletedAt === null;

export const fileExtensionLabel = (name: string | null) => {
  if (name === null) {
    return "";
  }

  const dot = name.lastIndexOf(".");

  return dot > 0 ? name.slice(dot + 1).toUpperCase() : "";
};

const whereFrom = (row: ListedItem) =>
  row.fields.site ?? (row.fields.url === null ? null : urlHost(row.fields.url));

const cardKind = (row: ListedItem) => {
  const { kind, originalName } = row.fields;

  if (kind === "file") {
    return fileExtensionLabel(originalName) || KIND_LABELS.file;
  }

  return isUrlKind(kind) ? (whereFrom(row) ?? KIND_LABELS[kind]) : KIND_LABELS[kind];
};

export const cardMeta = (row: ListedItem, nowMs: number) => {
  const parts = [cardKind(row)];

  parts.push(
    relativeTimeLabel(row.fields.savedAt, nowMs, { inSentence: true }).replace(/ ago$/u, ""),
  );
  const tags = row.tags.slice(0, 3).map((tag) => `#${tag}`);

  if (tags.length > 0) {
    parts.push(tags.join(" "));
  }

  return parts.join(" · ");
};

export const readingNotice = (reading: Reading) => {
  if (reading.state === "pending") {
    return "Not read yet. The page is read in the cloud, and its text appears here soon.";
  }

  return reading.state === "failed" ? reading.error : null;
};
