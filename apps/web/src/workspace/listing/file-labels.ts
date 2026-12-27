import type { Reading } from "@repo/contract/workspace/file-reading";
import { KIND_LABELS } from "@repo/client/workspace-labels";
import { isUrlKind } from "@repo/contract/files/file-kind";
import { urlHost } from "@repo/contract/files/file-url";
import { relativeTimeLabel } from "@repo/client/relative-time";
import type { ListedFile } from "@repo/client/workspace-queries";

export const coverOf = (row: ListedFile) =>
  row.fields.coverSha ?? (row.fields.kind === "image" ? row.fields.originalSha : null);

export const isUrlFile = (fields: Pick<ListedFile["fields"], "kind" | "url">) =>
  fields.url !== null && isUrlKind(fields.kind);

export const readsFileText = (
  fields: Pick<ListedFile["fields"], "deletedAt" | "kind" | "originalSha" | "url">,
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

const whereFrom = (row: ListedFile) =>
  row.fields.site ?? (row.fields.url === null ? null : urlHost(row.fields.url));

const cardKind = (row: ListedFile) => {
  const { kind, originalName } = row.fields;

  if (kind === "file") {
    return fileExtensionLabel(originalName) || KIND_LABELS.file;
  }

  return isUrlKind(kind) ? (whereFrom(row) ?? KIND_LABELS[kind]) : KIND_LABELS[kind];
};

export const cardMeta = (row: ListedFile, nowMs: number) => {
  const parts = [cardKind(row)];

  parts.push(
    relativeTimeLabel(row.fields.savedAt, nowMs, { inSentence: true }).replace(/ ago$/u, ""),
  );

  return parts.join(" · ");
};

export const readingNotice = (reading: Reading) => {
  if (reading.state === "pending") {
    return "Not read yet. The page is read in the cloud, and its text appears here soon.";
  }

  return reading.state === "failed" ? reading.error : null;
};
