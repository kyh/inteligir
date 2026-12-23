import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import type { UseQueryResult } from "@tanstack/react-query";

export type WorkspaceRead<T> = Pick<
  UseQueryResult<T>,
  "data" | "error" | "fetchStatus" | "isPlaceholderData"
>;

export type ReadStatus<T> =
  | { readonly kind: "answered"; readonly data: T; readonly lent: boolean }
  | { readonly kind: "needs-connection" }
  | { readonly kind: "missing"; readonly error: Error }
  | { readonly kind: "unreachable"; readonly error: Error }
  | { readonly kind: "loading" };

export const readStatus = <T>({
  data,
  error,
  fetchStatus,
  isPlaceholderData,
}: WorkspaceRead<T>) => {
  const waits = fetchStatus === "paused";

  if (data !== undefined && !(isPlaceholderData && waits)) {
    return { data, kind: "answered", lent: isPlaceholderData } satisfies ReadStatus<T>;
  }

  if (waits) {
    return { kind: "needs-connection" } satisfies ReadStatus<T>;
  }

  if (error === null) {
    return { kind: "loading" } satisfies ReadStatus<T>;
  }

  return (
    isOrpcError(error) && error.defined && error.code === NotFoundError.code
      ? { error, kind: "missing" }
      : { error, kind: "unreachable" }
  ) satisfies ReadStatus<T>;
};
