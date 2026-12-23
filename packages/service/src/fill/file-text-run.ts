import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { aiReadingOn } from "../workspace/ai-reading.ts";
import { withArticle } from "../workspace/article-body.ts";
import { fileOf } from "../workspace/file-names.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import { writeFile } from "../workspace/file-writes.ts";
import { readFileWhole } from "../workspace/workspace-rows.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import type { WorkspaceWriter, WriteScope } from "../workspace/workspace-store.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import {
  fileTextJobSchema,
  isModelRead,
  isTextFileKind,
  transcribedVideo,
} from "../workspace/file-text-job.ts";
import type { FileText, FileTextJob, TextFileKind, VideoText } from "../workspace/file-text-job.ts";
import { audioParagraphs } from "./audio-text.ts";
import { FILE_STORE } from "../blobs/blob-store-of.ts";
import { imageParagraphs } from "./image-text.ts";
import { pdfParagraphs } from "./pdf-text.ts";
import { youTubeParagraphs } from "./video-text.ts";

const writtenSchema = z.enum(["written", "stale"]);

/** The id of the heading a video's transcript sits under, closing its article. */
export const TRANSCRIPT_BLOCK_ID = "transcript";

export const TRANSCRIPT_HEADING = "Transcript";

interface Whole {
  readonly file: StoredFile;
  readonly blocks: readonly BodyBlock[];
  readonly bodyVersion: number;
}

export interface TextReaders {
  readonly file: (kind: TextFileKind, bytes: Uint8Array) => Promise<readonly string[]>;
  readonly video: (videoId: string) => Promise<readonly string[]>;
}

const articleBlocksOf = (blocks: readonly BodyBlock[]) =>
  blocks.flatMap(({ block, section }) => (section === "article" ? [block] : []));

const transcriptAt = (article: readonly WorkspaceBlock[]) =>
  article.findIndex(({ id }) => id === TRANSCRIPT_BLOCK_ID);

const isFileJob = (job: FileTextJob): job is FileText => "sha" in job;

const fileWaits = (whole: Whole | null, job: FileText): whole is Whole =>
  whole !== null &&
  whole.file.fields.deletedAt === null &&
  isTextFileKind(whole.file.fields.kind) &&
  whole.file.fields.originalSha === job.sha &&
  (job.again || !whole.blocks.some(({ section }) => section === "article"));

const videoWaits = (whole: Whole | null, job: VideoText): whole is Whole =>
  whole !== null &&
  transcribedVideo(whole.file.fields) === job.video &&
  (job.again || transcriptAt(articleBlocksOf(whole.blocks)) === -1);

const waits = (whole: Whole | null, job: FileTextJob): whole is Whole =>
  isFileJob(job) ? fileWaits(whole, job) : videoWaits(whole, job);

const bytesOf = async (accountId: string, sha: string) => {
  const held = await fileOf(db, accountId, sha);
  const read = held === null ? null : await FILE_STORE.read(held.pathname, null);

  return read === null ? null : new Uint8Array(await new Response(read.body).arrayBuffer());
};

const paragraphBlocks = (paragraphs: readonly string[]) =>
  paragraphs.map(
    (text) =>
      ({ children: [{ text }], id: crypto.randomUUID(), type: "p" }) satisfies WorkspaceBlock,
  );

const withTranscript = (blocks: readonly BodyBlock[], paragraphs: readonly string[]) => {
  const article = articleBlocksOf(blocks);
  const at = transcriptAt(article);

  return withArticle(blocks, [
    ...(at === -1 ? article : article.slice(0, at)),
    {
      children: [{ text: TRANSCRIPT_HEADING }],
      id: TRANSCRIPT_BLOCK_ID,
      type: "h2",
    } satisfies WorkspaceBlock,
    ...paragraphBlocks(paragraphs),
  ]);
};

const bodyOf = (whole: Whole, job: FileTextJob, paragraphs: readonly string[]) =>
  isFileJob(job)
    ? withArticle(whole.blocks, paragraphBlocks(paragraphs))
    : withTranscript(whole.blocks, paragraphs);

const writeText = async (
  writer: WorkspaceWriter,
  job: FileTextJob,
  paragraphs: readonly string[],
) =>
  await writeWorkspace(
    writer,
    { answer: writtenSchema, opId: undefined },
    async (scope: WriteScope) => {
      const whole = await readFileWhole(scope.tx, scope.accountId, job.fileId);

      if (!waits(whole, job)) {
        return "stale";
      }

      const { fields } = whole.file;
      const body = bodyOf(whole, job, paragraphs);
      await writeFile(scope, { before: whole.file, body, fields, fileId: job.fileId });

      return "written";
    },
  );

const readFile = async (kind: TextFileKind, bytes: Uint8Array) => {
  switch (kind) {
    case "pdf": {
      return await pdfParagraphs(bytes);
    }

    case "image": {
      return await imageParagraphs(bytes);
    }

    case "audio":
    case "video": {
      return await audioParagraphs(bytes);
    }

    default: {
      throw new Error(`unexpected ${String(kind satisfies never)}`);
    }
  }
};

const mayRead = async (accountId: string, { file }: Whole) =>
  !isModelRead(file.fields.kind) || (await aiReadingOn(db, accountId));

const paragraphsOf = async (
  readers: TextReaders,
  accountId: string,
  whole: Whole,
  job: FileTextJob,
) => {
  if (!isFileJob(job)) {
    return await readers.video(job.video);
  }

  const { kind } = whole.file.fields;
  const bytes = await bytesOf(accountId, job.sha);

  if (bytes === null || !isTextFileKind(kind)) {
    return [];
  }

  // The switch may have been turned off while the bytes were fetched.
  return (await mayRead(accountId, whole)) ? await readers.file(kind, bytes) : [];
};

export const fileTextRun = (readers: TextReaders) =>
  ({
    payload: fileTextJobSchema,
    run: async (job, { accountId }) => {
      const whole = await readFileWhole(db, accountId, job.fileId);

      if (!waits(whole, job) || !(await mayRead(accountId, whole))) {
        return "done";
      }

      const paragraphs = await paragraphsOf(readers, accountId, whole, job);

      if (paragraphs.length === 0) {
        return "done";
      }

      const writer = { accountId, actor: { kind: "fill" } } satisfies WorkspaceWriter;
      const written = await writeText(writer, job, paragraphs);

      if (!written.ok && written.refusal.kind === "busy") {
        return "retry";
      }

      if (!written.ok && written.refusal.kind !== "gone") {
        console.warn({ event: "file-text-refused", refusal: written.refusal.kind });
      }

      return "done";
    },
    tries: { kind: "until-done" },
  }) satisfies JobRun<FileTextJob>;

export const FILE_TEXT_RUN = fileTextRun({ file: readFile, video: youTubeParagraphs });
