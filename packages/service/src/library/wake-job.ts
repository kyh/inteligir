import { z } from "zod";

import type { JobRun } from "./job-queue.ts";
import { readItem } from "./library-rows.ts";
import { writeLibrary } from "./library-store.ts";
import type { WriteScope } from "./library-store.ts";
import { landFields } from "./library-writes.ts";

const WAKE_TRIES = 6;

const wakeJobSchema = z.strictObject({
  itemId: z.string().min(1).max(128),
  until: z.number().int().nonnegative(),
});

type WakeJob = z.infer<typeof wakeJobSchema>;

const wokenSchema = z.enum(["woken", "stale"]);

export const askWakes = async (scope: WriteScope, ids: readonly string[], until: number) => {
  await scope.askJobs(
    ids.map((itemId) => ({
      afterMs: Math.max(0, until - scope.now),
      id: `wake:${itemId}`,
      kind: "wake" as const,
      payload: { itemId, until } satisfies WakeJob,
    })),
  );
};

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
