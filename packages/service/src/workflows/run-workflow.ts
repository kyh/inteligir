import { beginRun, endRun, failRun, takeStep } from "./run-steps.ts";

/**
 * Takes one event through a workflow, a step at a time. Vercel Workflows runs it: each step is tried
 * again when it fails, and goes on where it was after a deployment or a crash.
 */
export const runWorkflow = async (userId: string, runId: string) => {
  "use workflow";

  try {
    let next = await beginRun(userId, runId);

    while (next !== null) {
      // oxlint-disable-next-line no-await-in-loop -- each step names the next
      next = await takeStep(userId, runId, next);
    }

    await endRun(userId, runId);
  } catch {
    await failRun(userId, runId);
  }
};
