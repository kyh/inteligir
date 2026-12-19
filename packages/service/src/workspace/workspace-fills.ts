import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";

import type { FillJob } from "./fill-job.ts";

type Read = Pick<WorkspaceFileFields, "deletedAt" | "reading" | "url">;

interface Landed {
  readonly id: string;
  readonly before: Read | null;
  readonly fields: Read;
  readonly cover?: string | null | undefined;
}

const awaitedUrl = ({ deletedAt, reading, url }: Read) =>
  reading.state === "pending" && deletedAt === null ? url : null;

/** The reading a landing owes: one for a live link it leaves waiting on a page it did not wait on before. */
export const fillAsksOf = ({ before, cover = null, fields, id }: Landed) => {
  const url = awaitedUrl(fields);

  if (url === null || (before !== null && awaitedUrl(before) === url)) {
    return [];
  }

  const payload: FillJob = { coverHint: cover, fileId: id, url };

  return [{ id: `fill:${id}`, kind: "fill" as const, payload }];
};
