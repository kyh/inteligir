import { youTubeVideoId } from "@repo/contract/items/item-url";
import { shownFileSha } from "@repo/contract/library/library-item";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { z } from "zod";

import type { WriteScope } from "./library-store.ts";

const fileTextSchema = z.strictObject({
  again: z.boolean().default(false),
  itemId: z.string().min(1).max(128),
  sha: z.string().regex(/^[0-9a-f]{64}$/u),
});

const videoTextSchema = z.strictObject({
  again: z.boolean().default(false),
  itemId: z.string().min(1).max(128),
  video: z.string().regex(/^[\w-]{6,20}$/u),
});

/** One item's own words read off the machine: a file's by its sha, a YouTube video's by its id. */
export const fileTextJobSchema = z.union([fileTextSchema, videoTextSchema]);

export type FileTextJob = z.infer<typeof fileTextJobSchema>;

export type FileText = z.infer<typeof fileTextSchema>;

export type VideoText = z.infer<typeof videoTextSchema>;

type Read = Pick<
  LibraryItemFields,
  "deletedAt" | "editedSha" | "kind" | "originalSha" | "reading" | "url"
>;

interface Landed {
  readonly id: string;
  readonly before: Read | null;
  readonly fields: Read;
}

const TEXT_FILE_KINDS = ["pdf", "image", "audio", "video"] as const;

export type TextFileKind = (typeof TEXT_FILE_KINDS)[number];

export const isTextFileKind = (kind: LibraryItemFields["kind"]): kind is TextFileKind =>
  TEXT_FILE_KINDS.some((known) => known === kind);

export const readsText = (fields: Read) =>
  isTextFileKind(fields.kind) && fields.deletedAt === null && fields.originalSha !== null;

/** The YouTube video a read video link plays, whose transcript joins its article. */
export const transcribedVideo = (fields: Read) =>
  fields.kind === "video" &&
  fields.deletedAt === null &&
  fields.originalSha === null &&
  fields.url !== null &&
  fields.reading.state === "read"
    ? youTubeVideoId(fields.url)
    : null;

const asksText = ({ before, fields }: Landed) =>
  readsText(fields) &&
  (before === null ||
    before.deletedAt !== null ||
    before.kind !== fields.kind ||
    before.originalSha !== fields.originalSha);

const asksVideo = ({ before, fields }: Landed) => {
  const video = transcribedVideo(fields);

  return video !== null && (before === null || transcribedVideo(before) !== video) ? video : null;
};

export const fileTextJobId = (itemId: string) => `file-text:${itemId}`;

const askOf = (payload: FileTextJob) => ({
  id: fileTextJobId(payload.itemId),
  kind: "file-text" as const,
  payload,
});

/** The read a landing owes: a file's words once its item holds a new file, a video's once it is read. */
export const fileTextAsksOf = (landed: Landed) => {
  const sha = shownFileSha(landed.fields);
  const video = asksVideo(landed);

  if (asksText(landed) && sha !== null) {
    return [askOf({ again: false, itemId: landed.id, sha })];
  }

  return video === null ? [] : [askOf({ again: false, itemId: landed.id, video })];
};

export const askFileTextAgain = async (scope: WriteScope, itemId: string, sha: string) => {
  await scope.askJobs([askOf({ again: true, itemId, sha })]);
};
