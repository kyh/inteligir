import { COMMON_ERROR_STATUSES } from "@orpc/client";
import { isORPCError } from "@repo/contract/client/orpc-error";

import { errorFields } from "./log.ts";

const STATUSES: ReadonlyMap<string, number> = new Map(Object.entries(COMMON_ERROR_STATUSES));

const isAnswer = (cause: unknown) =>
  isORPCError(cause) && (cause.defined || (STATUSES.get(cause.code) ?? 500) < 500);

/** Logs a call that broke. One that was turned away on purpose is no failure. */
export const logORPCError = (event: string, path: readonly string[], cause: unknown) => {
  if (!isAnswer(cause)) {
    console.error({ event, path: path.join("."), ...errorFields(cause) });
  }
};
