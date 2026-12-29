import { ORPCError } from "@orpc/client";

export const isORPCError = (error: unknown): error is ORPCError<string, unknown> =>
  error instanceof ORPCError;

/** What the server said of a refusal, or `fallback` when the call broke instead. */
export const refusalText = (error: Error, fallback: string) =>
  error instanceof ORPCError && error.defined && error.message !== "" ? error.message : fallback;
