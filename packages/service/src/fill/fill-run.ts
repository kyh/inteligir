import { keepBlob } from "../blobs/keep-blob.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { fillJobSchema } from "../workspace/fill-job.ts";
import type { FillJob } from "../workspace/fill-job.ts";
import { fillWaits, writeFill } from "./fill-write.ts";
import { PAGE_UNREACHED } from "./fill-sentences.ts";
import { fetchPage } from "./page-fetch.ts";
import type { PageFetch } from "./page-fetch.ts";
import { readPage } from "./read-page.ts";
import type { ReadPorts } from "./read-page.ts";

const FILL_TRIES = 4;

const fillWriter = (accountId: string) =>
  ({ accountId, actor: { kind: "fill" } }) satisfies WorkspaceWriter;

const keptSha = async (writer: WorkspaceWriter, file: Parameters<ReadPorts["keep"]>[0]) => {
  const kept = await keepBlob(writer, file.bytes, file.mime);

  if (!kept.ok) {
    console.warn({ event: "fill-file-refused", refusal: kept.refusal.kind });
  }

  return kept.ok ? kept.value : null;
};

export const fillRun = (fetch: PageFetch) =>
  ({
    payload: fillJobSchema,
    run: async (job, { final, ...attempt }) => {
      const { accountId } = attempt;

      if (!(await fillWaits(accountId, job))) {
        return "done";
      }

      const writer = fillWriter(accountId);
      const keep: ReadPorts["keep"] = async (file) => await keptSha(writer, file);
      const read = await readPage({ fetch, keep }, job);

      if (read.kind === "retry" && !final) {
        return "retry";
      }

      await writeFill(
        writer,
        { attempt, job },
        read.kind === "retry" ? { kind: "failed", sentence: read.sentence } : read.result,
      );

      return "done";
    },
    tries: {
      exhausted: async (job, attempt) => {
        await writeFill(
          fillWriter(attempt.accountId),
          { attempt, job },
          { kind: "failed", sentence: PAGE_UNREACHED },
        );
      },
      kind: "at-most",
      max: FILL_TRIES,
    },
  }) satisfies JobRun<FillJob>;

export const FILL_RUN = fillRun(fetchPage);
