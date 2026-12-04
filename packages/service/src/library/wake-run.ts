import { z } from "zod";

import type { JobRun } from "./job-queue.ts";
import { readItem } from "./library-rows.ts";
import { writeLibrary } from "./library-store.ts";
import { landFields } from "./library-writes.ts";
import { wakeJobSchema } from "./wake-job.ts";
import type { WakeJob } from "./wake-job.ts";

const WAKE_TRIES = 6;

const wokenSchema = z.enum(["woken", "stale"]);

export const WAKE_RUN: JobRun<WakeJob> = {
  payload: wakeJobSchema,
  run: async ({ itemId, until }, { accountId }) => {
    const landed = await writeLibrary(
      { accountId, actor: { kind: "fill" } },
      { answer: wokenSchema, opId: undefined },
      async (scope) => {
        const held = await readItem(scope.tx, scope.accountId, itemId);
        const inbox = held?.fields.inbox;

        if (held === null || inbox?.state !== "snoozed" || inbox.until !== until) {
          return "stale";
        }

        await landFields(scope, held, { ...held.fields, inbox: { state: "new" } });

        return "woken";
      },
    );

    return !landed.ok && landed.refusal.kind === "busy" ? "retry" : "done";
  },
  tries: {
    exhausted: async ({ itemId }) => {
      await Promise.resolve();
      console.warn({ event: "wake-gave-up", itemId });
    },
    kind: "at-most",
    max: WAKE_TRIES,
  },
};
