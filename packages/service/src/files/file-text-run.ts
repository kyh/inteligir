import { shownFileSha } from "@repo/contract/library/library-item";
import type { BodyBlock } from "@repo/contract/library/derive-item";
import type { LibraryBlock } from "@repo/contract/library/library-nodes";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { withArticle } from "../library/article-body.ts";
import { fileOf } from "../library/file-names.ts";
import { foldReading } from "../library/library-change-sets.ts";
import type { JobRun } from "../library/job-queue.ts";
import { landItem } from "../library/library-landing.ts";
import { readItemWhole } from "../library/library-rows.ts";
import type { StoredItem } from "../library/library-rows.ts";
import type { LibraryWriter, WriteScope } from "../library/library-store.ts";
import { writeLibrary } from "../library/library-store.ts";
import { fileTextJobSchema, isTextFileKind, transcribedVideo } from "../library/file-text-job.ts";
import type { FileText, FileTextJob, TextFileKind, VideoText } from "../library/file-text-job.ts";
import { audioParagraphs } from "./audio-text.ts";
import { FILE_STORE } from "./file-store-of.ts";
import { imageParagraphs } from "./image-text.ts";
import { pdfParagraphs } from "./pdf-text.ts";
import { youTubeParagraphs } from "./video-text.ts";

const landedSchema = z.enum(["landed", "stale"]);

/** The id of the heading a video's transcript sits under, closing its article. */
export const TRANSCRIPT_BLOCK_ID = "transcript";

export const TRANSCRIPT_HEADING = "Transcript";

interface Whole {
  readonly item: StoredItem;
  readonly blocks: readonly BodyBlock[];
  readonly bodyVersion: number;
}

export interface TextReaders {
  readonly file: (kind: TextFileKind, bytes: Uint8Array) => Promise<readonly string[]>;
  readonly video: (videoId: string) => Promise<readonly string[]>;
}

const articleBlocksOf = (blocks: readonly BodyBlock[]) =>
  blocks.flatMap(({ block, section }) => (section === "article" ? [block] : []));

const transcriptAt = (article: readonly LibraryBlock[]) =>
  article.findIndex(({ id }) => id === TRANSCRIPT_BLOCK_ID);

const isFileJob = (job: FileTextJob): job is FileText => "sha" in job;

const fileWaits = (whole: Whole | null, job: FileText): whole is Whole =>
  whole !== null &&
  whole.item.fields.deletedAt === null &&
  isTextFileKind(whole.item.fields.kind) &&
  shownFileSha(whole.item.fields) === job.sha &&
  (job.again || !whole.blocks.some(({ section }) => section === "article"));

const videoWaits = (whole: Whole | null, job: VideoText): whole is Whole =>
  whole !== null &&
  transcribedVideo(whole.item.fields) === job.video &&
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
    (text) => ({ children: [{ text }], id: crypto.randomUUID(), type: "p" }) satisfies LibraryBlock,
  );

/** A video's article as it stands, its old transcript, if any, replaced by the new one. */
const withTranscript = (blocks: readonly BodyBlock[], paragraphs: readonly string[]) => {
  const article = articleBlocksOf(blocks);
  const at = transcriptAt(article);

  return withArticle(blocks, [
    ...(at === -1 ? article : article.slice(0, at)),
    {
      children: [{ text: TRANSCRIPT_HEADING }],
      id: TRANSCRIPT_BLOCK_ID,
      type: "h2",
    } satisfies LibraryBlock,
    ...paragraphBlocks(paragraphs),
  ]);
};

const bodyOf = (whole: Whole, job: FileTextJob, paragraphs: readonly string[]) =>
  isFileJob(job)
    ? withArticle(whole.blocks, paragraphBlocks(paragraphs))
    : withTranscript(whole.blocks, paragraphs);

const landText = async (writer: LibraryWriter, job: FileTextJob, paragraphs: readonly string[]) =>
  await writeLibrary(
    writer,
    { answer: landedSchema, opId: undefined },
    async (scope: WriteScope) => {
      const whole = await readItemWhole(scope.tx, scope.accountId, job.itemId);

      if (!waits(whole, job)) {
        return "stale";
      }

      const { fields } = whole.item;
      const body = bodyOf(whole, job, paragraphs);
      await landItem(scope, { before: whole.item, body, fields, itemId: job.itemId });
      await foldReading(scope, {
        after: fields,
        before: fields,
        itemId: job.itemId,
        versionAfter: whole.bodyVersion + 1,
        versionBefore: whole.bodyVersion,
      });

      return "landed";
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

const paragraphsOf = async (
  readers: TextReaders,
  accountId: string,
  whole: Whole,
  job: FileTextJob,
) => {
  if (!isFileJob(job)) {
    return await readers.video(job.video);
  }

  const { kind } = whole.item.fields;
  const bytes = await bytesOf(accountId, job.sha);

  return bytes === null || !isTextFileKind(kind) ? [] : await readers.file(kind, bytes);
};

export const fileTextRun = (readers: TextReaders) =>
  ({
    payload: fileTextJobSchema,
    run: async (job, { accountId }) => {
      const whole = await readItemWhole(db, accountId, job.itemId);

      if (!waits(whole, job)) {
        return "done";
      }

      const paragraphs = await paragraphsOf(readers, accountId, whole, job);

      if (paragraphs.length === 0) {
        return "done";
      }

      const writer = { accountId, actor: { kind: "fill" } } satisfies LibraryWriter;
      const landed = await landText(writer, job, paragraphs);

      if (!landed.ok && landed.refusal.kind === "busy") {
        return "retry";
      }

      if (!landed.ok && landed.refusal.kind !== "gone") {
        console.warn({ event: "file-text-refused", refusal: landed.refusal.kind });
      }

      return "done";
    },
    tries: { kind: "until-done" },
  }) satisfies JobRun<FileTextJob>;

export const FILE_TEXT_RUN = fileTextRun({ file: readFile, video: youTubeParagraphs });
