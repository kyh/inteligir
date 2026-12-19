import { kindForUrl, urlKey } from "@repo/contract/files/file-url";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { withPage, withReading } from "@repo/contract/workspace/file-reading";
import type { ReadPage } from "@repo/contract/workspace/file-reading";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { withArticle } from "../workspace/article-body.ts";
import { landFile } from "../workspace/workspace-landing.ts";
import { readFileRow, readFileWhole } from "../workspace/workspace-rows.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import type { WorkspaceWriter, WriteScope } from "../workspace/workspace-store.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import type { FillJob } from "../workspace/fill-job.ts";
import { TEXT_NOT_SAVED } from "./fill-sentences.ts";

export type FillLanding =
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
  landing: Extract<FillLanding, { kind: "read" }>,
  now: number,
) => {
  const upgraded = kindForUrl(landing.finalUrl);

  const kind =
    fields.kind === "link"
      ? (landing.playable ?? (upgraded === "link" ? fields.kind : upgraded))
      : fields.kind;

  const page = { coverSha: landing.coverSha, facts: landing.facts, title: landing.title ?? "" };

  return { ...withPage(fields, page, now), kind } satisfies WorkspaceFileFields;
};

const landedOn = (
  { blocks, file }: { readonly blocks: readonly BodyBlock[]; readonly file: StoredFile },
  landing: FillLanding,
  now: number,
) => {
  const { fields } = file;

  switch (landing.kind) {
    case "failed": {
      return {
        body: null,
        fields: withReading(fields, { at: now, error: landing.sentence, kind: "failed" }),
      };
    }

    case "file": {
      const filled: WorkspaceFileFields = {
        ...fields,
        coverSha: landing.fileKind === "image" ? landing.originalSha : fields.coverSha,
        kind: landing.fileKind,
        originalName: landing.originalName,
        originalSha: landing.originalSha,
      };

      return { body: null, fields: withReading(filled, { at: now, kind: "read" }) };
    }

    case "read": {
      return {
        body: landing.article.length === 0 ? null : withArticle(blocks, landing.article),
        fields: readFields(fields, landing, now),
      };
    }

    default: {
      throw new Error(`unexpected ${String(landing satisfies never)}`);
    }
  }
};

const landOnce = async (writer: WorkspaceWriter, job: FillJob, landing: FillLanding) =>
  await writeWorkspace(
    writer,
    { answer: filledSchema, opId: undefined },
    async (scope: WriteScope) => {
      const whole = await readFileWhole(scope.tx, scope.accountId, job.fileId);

      if (whole === null || !waiting(whole.file, job.url)) {
        return "stale";
      }

      const { body, fields } = landedOn(whole, landing, scope.now);
      await landFile(scope, { before: whole.file, body, fields, fileId: job.fileId });

      return landing.kind === "failed" ? "failed" : "filled";
    },
  );

export const landFill = async (writer: WorkspaceWriter, job: FillJob, landing: FillLanding) => {
  const landed = await landOnce(writer, job, landing);

  if (landed.ok || landed.refusal.kind === "gone") {
    return;
  }

  const { kind } = landed.refusal;

  if (kind === "busy" || kind === "blob-missing") {
    throw new Error(`the reading's landing was refused (${kind}), so it is tried again`);
  }

  if (landing.kind === "failed") {
    console.error({ event: "fill-failure-refused", refusal: kind });

    return;
  }

  console.warn({ event: "fill-landing-refused", refusal: kind });
  await landFill(writer, job, { kind: "failed", sentence: TEXT_NOT_SAVED });
};
