import { kindForUrl, urlKey } from "@repo/contract/files/file-url";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { withPage, withReading } from "@repo/contract/workspace/file-reading";
import type { ReadPage } from "@repo/contract/workspace/file-reading";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { db } from "@repo/db/drizzle-client";
import { keepsArticleApart } from "@repo/contract/workspace/file-makes";
import { z } from "zod";

import { keepArticle, withArticle } from "../workspace/article-body.ts";
import { writeFile } from "../workspace/file-writes.ts";
import { readFileRow, readFileWhole } from "../workspace/workspace-rows.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import type { WorkspaceWriter, WriteScope } from "../workspace/workspace-store.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import type { FillJob } from "../workspace/fill-job.ts";
import { holdsLease } from "../workspace/job-queue.ts";
import type { JobAttempt } from "../workspace/job-queue.ts";
import { TEXT_NOT_SAVED } from "./fill-sentences.ts";

export type FillResult =
  | {
      readonly kind: "read";
      readonly article: readonly WorkspaceBlock[];
      readonly coverSha: string | null;
      readonly facts: ReadPage["facts"];
      readonly finalUrl: string;
      readonly playable: "video" | "audio" | null;
      readonly title: string | null;
    }
  | {
      readonly kind: "file";
      readonly fileKind: "image" | "pdf";
      readonly originalName: string;
      readonly originalSha: string;
    }
  | { readonly kind: "failed"; readonly sentence: string };

const filledSchema = z.enum(["filled", "failed", "stale"]);

const waiting = (file: StoredFile | null, url: string): file is StoredFile => {
  const held = file?.fields.url ?? null;

  return (
    file?.fields.deletedAt === null &&
    file.fields.reading.state === "pending" &&
    held !== null &&
    urlKey(held) === urlKey(url)
  );
};

export const fillWaits = async (accountId: string, job: FillJob) => {
  const held = await readFileRow(db, accountId, job.fileId);

  return waiting(held?.file ?? null, job.url);
};

const readFields = (
  fields: WorkspaceFileFields,
  result: Extract<FillResult, { kind: "read" }>,
  now: number,
) => {
  const upgraded = kindForUrl(result.finalUrl);

  const kind =
    fields.kind === "url"
      ? (result.playable ?? (upgraded === "url" ? fields.kind : upgraded))
      : fields.kind;

  const page = { coverSha: result.coverSha, facts: result.facts, title: result.title ?? "" };

  return { ...withPage(fields, page, now), kind } satisfies WorkspaceFileFields;
};

const readOnto = (
  { blocks, file }: { readonly blocks: readonly BodyBlock[]; readonly file: StoredFile },
  result: FillResult,
  now: number,
) => {
  const { fields } = file;

  switch (result.kind) {
    case "failed": {
      return {
        body: null,
        fields: withReading(fields, { at: now, error: result.sentence, kind: "failed" }),
      };
    }

    case "file": {
      const filled: WorkspaceFileFields = {
        ...fields,
        coverSha: result.fileKind === "image" ? result.originalSha : fields.coverSha,
        kind: result.fileKind,
        originalName: result.originalName,
        originalSha: result.originalSha,
      };

      return { body: null, fields: withReading(filled, { at: now, kind: "read" }) };
    }

    case "read": {
      const read = readFields(fields, result, now);
      const inside = result.article.length > 0 && !keepsArticleApart(read.kind);

      return { body: inside ? withArticle(blocks, result.article) : null, fields: read };
    }

    default: {
      throw new Error(`unexpected ${String(result satisfies never)}`);
    }
  }
};

interface FillAttempt {
  readonly attempt: JobAttempt;
  readonly job: FillJob;
}

const writeOnce = async (
  writer: WorkspaceWriter,
  { attempt, job }: FillAttempt,
  result: FillResult,
) =>
  await writeWorkspace(
    writer,
    { answer: filledSchema, opId: undefined },
    async (scope: WriteScope) => {
      const whole = await readFileWhole(scope.tx, scope.accountId, job.fileId);

      if (whole === null || !waiting(whole.file, job.url)) {
        return "stale";
      }

      // A Refresh pressed while this try was out asked for the page anew, and only that run can say it failed.
      if (result.kind === "failed" && !(await holdsLease(scope.tx, attempt))) {
        return "stale";
      }

      const { body, fields } = readOnto(whole, result, scope.now);
      await writeFile(scope, { before: whole.file, body, fields, fileId: job.fileId });

      if (result.kind === "read" && keepsArticleApart(fields.kind)) {
        await keepArticle(scope, job.fileId, result.article);
      }

      return result.kind === "failed" ? "failed" : "filled";
    },
  );

export const writeFill = async (
  writer: WorkspaceWriter,
  filling: FillAttempt,
  result: FillResult,
) => {
  const written = await writeOnce(writer, filling, result);

  if (written.ok || written.refusal.kind === "gone") {
    return;
  }

  const { kind } = written.refusal;

  if (kind === "busy" || kind === "blob-missing") {
    throw new Error(`the reading's write was refused (${kind}), so it is tried again`);
  }

  if (result.kind === "failed") {
    console.error({ event: "fill-failure-refused", refusal: kind });

    return;
  }

  console.warn({ event: "fill-write-refused", refusal: kind });
  await writeFill(writer, filling, { kind: "failed", sentence: TEXT_NOT_SAVED });
};
