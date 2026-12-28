import { COMMON_ERROR_STATUSES } from "@orpc/client";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";

import { errorFields } from "../log.ts";

const STATUSES: ReadonlyMap<string, number> = new Map(Object.entries(COMMON_ERROR_STATUSES));

/** Logs a call that broke. One refused in the contract's own words is no failure. */
export const logRpcFailure = (event: string, path: readonly string[], cause: unknown) => {
  if (isOrpcError(cause) && cause.defined) {
    return;
  }

  const fields = { event, path: path.join("."), ...errorFields(cause) };
  const status = isOrpcError(cause) ? STATUSES.get(cause.code) : undefined;

  if (status !== undefined && status < 500) {
    console.warn({ ...fields, status });

    return;
  }

  console.error(fields);
};
