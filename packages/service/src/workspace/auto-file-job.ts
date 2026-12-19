import { z } from "zod";

import type { WriteScope } from "./workspace-store.ts";

export const autoFileJobSchema = z.strictObject({ fileId: z.string().min(1).max(128) });

export type AutoFileJob = z.infer<typeof autoFileJobSchema>;

const AUTO_FILE_SETTLE_MS = 20_000;

export const askAutoFile = async (scope: WriteScope, fileId: string) => {
  const payload: AutoFileJob = { fileId };

  await scope.askJobs([
    { afterMs: AUTO_FILE_SETTLE_MS, id: `auto-file:${fileId}`, kind: "auto-file", payload },
  ]);
};
