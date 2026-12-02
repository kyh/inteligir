import { FEED_RUN } from "../feeds/feed-run.ts";
import { RELEASE_RUN } from "../files/file-release.ts";
import { AUTO_FILE_RUN } from "../filing/auto-file-run.ts";
import { FILE_TEXT_RUN } from "../files/file-text-run.ts";
import { FILL_RUN } from "../fill/fill-run.ts";
import { SWEEP_RUN } from "../library/library-sweeps.ts";
import { MEANING_RUN } from "../meaning/meaning-run.ts";
import { WAKE_RUN } from "../library/wake-job.ts";
import type { JobKind, JobOutcome, JobRun, Lease } from "../library/job-queue.ts";

type LeasedRun = (lease: Lease) => Promise<JobOutcome | "unreadable">;

export const leasedRun = <P>({ payload, run, tries }: JobRun<P>) =>
  (async ({ accountId, attempts, payload: stored }) => {
    const read = payload.safeParse(stored);

    if (!read.success) {
      return "unreadable";
    }

    const job = { accountId, attempts };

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
  "auto-file": leasedRun(AUTO_FILE_RUN),
  feed: leasedRun(FEED_RUN),
  "file-release": leasedRun(RELEASE_RUN),
  fill: leasedRun(FILL_RUN),
  meaning: leasedRun(MEANING_RUN),
  "file-text": leasedRun(FILE_TEXT_RUN),
  sweep: leasedRun(SWEEP_RUN),
  wake: leasedRun(WAKE_RUN),
};
