import { z } from "zod";

import { propertyDefs } from "./workspace-properties.ts";
import type { WriteScope } from "./workspace-store.ts";

export const autofillJobSchema = z.strictObject({ fileId: z.string().min(1).max(128) });

export type AutofillJob = z.infer<typeof autofillJobSchema>;

// Typing goes on for a while; one fill once it settles, not one per save.
const AUTOFILL_SETTLE_MS = 20_000;

/** Asks a fill for files that are new or whose text changed, when any property fills itself. */
export const askAutofills = async (scope: WriteScope, fileIds: readonly string[]) => {
  if (fileIds.length === 0) {
    return;
  }

  const defs = await propertyDefs(scope.tx, scope.accountId);

  if (!defs.some((def) => "autofill" in def && def.autofill !== undefined)) {
    return;
  }

  await scope.askJobs(
    fileIds.map((fileId) => {
      const payload: AutofillJob = { fileId };

      return {
        afterMs: AUTOFILL_SETTLE_MS,
        id: `autofill:${fileId}`,
        kind: "autofill" as const,
        payload,
      };
    }),
  );
};
