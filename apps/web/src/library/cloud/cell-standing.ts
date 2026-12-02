import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import type { UseQueryResult } from "@tanstack/react-query";

export type CellRead<T> = Pick<UseQueryResult<T>, "data" | "error" | "fetchStatus">;

export type CellStanding<T> =
  | { readonly kind: "answered"; readonly data: T }
  | { readonly kind: "needs-connection" }
  | { readonly kind: "missing"; readonly error: Error }
  | { readonly kind: "unreachable"; readonly error: Error }
  | { readonly kind: "loading" };

export const cellStanding = <T>({ data, error, fetchStatus }: CellRead<T>) => {
  if (data !== undefined) {
    return { data, kind: "answered" } satisfies CellStanding<T>;
  }

  if (fetchStatus === "paused") {
    return { kind: "needs-connection" } satisfies CellStanding<T>;
  }

  if (error === null) {
    return { kind: "loading" } satisfies CellStanding<T>;
  }

  return (
    isOrpcError(error) && error.defined && error.code === NotFoundError.code
      ? { error, kind: "missing" }
      : { error, kind: "unreachable" }
  ) satisfies CellStanding<T>;
};
