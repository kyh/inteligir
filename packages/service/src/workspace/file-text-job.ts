import { youTubeVideoId } from "@repo/contract/files/file-url";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { z } from "zod";

import type { WriteScope } from "./workspace-store.ts";

const fileTextSchema = z.strictObject({
  again: z.boolean().default(false),
  fileId: z.string().min(1).max(128),
  sha: z.string().regex(/^[0-9a-f]{64}$/u),
});

const videoTextSchema = z.strictObject({
  again: z.boolean().default(false),
  fileId: z.string().min(1).max(128),
  video: z.string().regex(/^[\w-]{6,20}$/u),
});

/** One file's own words read off the machine: a file's by its sha, a YouTube video's by its id. */
export const fileTextJobSchema = z.union([fileTextSchema, videoTextSchema]);

export type FileTextJob = z.infer<typeof fileTextJobSchema>;

export type FileText = z.infer<typeof fileTextSchema>;

export type VideoText = z.infer<typeof videoTextSchema>;

type Read = Pick<WorkspaceFileFields, "deletedAt" | "kind" | "originalSha" | "reading" | "url">;

interface Written {
  readonly id: string;
  readonly before: Read | null;
  readonly fields: Read;
}

const TEXT_FILE_KINDS = ["pdf", "image", "audio", "video"] as const;

/** The kinds a model reads; a PDF's words are taken from the file here. */
export const MODEL_READ_KINDS = ["image", "audio", "video"] as const satisfies TextFileKind[];

export const isModelRead = (kind: WorkspaceFileFields["kind"]) =>
  MODEL_READ_KINDS.some((known) => known === kind);

export type TextFileKind = (typeof TEXT_FILE_KINDS)[number];

export const isTextFileKind = (kind: WorkspaceFileFields["kind"]): kind is TextFileKind =>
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

const asksText = ({ before, fields }: Written) =>
  readsText(fields) &&
  (before === null ||
    before.deletedAt !== null ||
    before.kind !== fields.kind ||
    before.originalSha !== fields.originalSha);

const asksVideo = ({ before, fields }: Written) => {
  const video = transcribedVideo(fields);

  return video !== null && (before === null || transcribedVideo(before) !== video) ? video : null;
};

export const fileTextJobId = (fileId: string) => `file-text:${fileId}`;

const askOf = (payload: FileTextJob) => ({
  id: fileTextJobId(payload.fileId),
  kind: "file-text" as const,
  payload,
});

/** The read a write owes: a file's words once its file holds a new file, a video's once it is read. */
export const fileTextAsksOf = (written: Written) => {
  const sha = written.fields.originalSha;
  const video = asksVideo(written);

  if (asksText(written) && sha !== null) {
    return [askOf({ again: false, fileId: written.id, sha })];
  }

  return video === null ? [] : [askOf({ again: false, fileId: written.id, video })];
};

export const askFileTextAgain = async (scope: WriteScope, fileId: string, sha: string) => {
  await scope.askJobs([askOf({ again: true, fileId, sha })]);
};
