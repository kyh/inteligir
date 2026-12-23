import { workspaceConformance } from "@repo/contract/test-support/workspace-conformance.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS } from "../jobs/job-kinds.ts";
import { putTo, sha256Hex } from "../test-support/file-uploads.test-utils.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";

const NO_FILL = async () => {
  throw new Error("a shared case left a fill due, which reads the web");
};

const SETTLED_MS = 60_000;

dbSuite("the account's workspace", () => {
  workspaceConformance(async (run) => {
    const { accountId, workspace } = await personalWorkspace();
    await run({
      workspace,
      runDue: async () => {
        assert.partialDeepStrictEqual(
          await drainJobs({
            accountId,
            budgetMs: 50_000,
            clock: () => Date.now() + SETTLED_MS,
            runs: { ...JOB_RUNS, fill: NO_FILL },
          }),
          { dropped: 0, failed: 0 },
        );
      },
      upload: async (bytes, mime) => {
        const sha = sha256Hex(bytes);
        const reserved = await workspace.blobs.reserve({ bytes: bytes.byteLength, mime, sha });

        if (reserved.kind === "upload") {
          const stored = await putTo(reserved.url, bytes, mime);
          assert.strictEqual(stored.status, 200);
          await workspace.blobs.settle({ sha, uploadId: reserved.uploadId });
        }

        return sha;
      },
    });
  });
});
