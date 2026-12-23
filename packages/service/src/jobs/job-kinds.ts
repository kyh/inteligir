import { RELEASE_RUN } from "../blobs/blob-release.ts";
import { AUTOFILL_RUN } from "../autofill/autofill-run.ts";
import { FILE_TEXT_RUN } from "../fill/file-text-run.ts";
import { FILL_RUN } from "../fill/fill-run.ts";
import { MEANING_RUN } from "../meaning/meaning-run.ts";
import type { JobKind, JobOutcome, JobRun, Lease } from "../workspace/job-queue.ts";

type LeasedRun = (lease: Lease) => Promise<JobOutcome | "unreadable">;

export const leasedRun = <P>({ payload, run, tries }: JobRun<P>) =>
  (async ({ accountId, attempts, id, payload: stored, runAt }) => {
    const read = payload.safeParse(stored);

    if (!read.success) {
      return "unreadable";
    }

    const job = { accountId, attempts, id, runAt };

    if (tries.kind === "until-done") {
      return await run(read.data, { ...job, final: false });
    }

    if (attempts > tries.max) {
      await tries.exhausted(read.data, job);

      return "done";
    }

    return await run(read.data, { ...job, final: attempts === tries.max });
  }) satisfies LeasedRun;

export type JobRuns = { readonly [K in JobKind]: LeasedRun };

export const JOB_RUNS: JobRuns = {
  autofill: leasedRun(AUTOFILL_RUN),
  "blob-release": leasedRun(RELEASE_RUN),
  fill: leasedRun(FILL_RUN),
  meaning: leasedRun(MEANING_RUN),
  "file-text": leasedRun(FILE_TEXT_RUN),
};
