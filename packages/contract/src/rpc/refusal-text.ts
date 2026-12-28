import { isOrpcError } from "./v1-errors.ts";

/** What the server said of a refusal, or `fallback` when the call broke instead. */
export const refusalText = (cause: unknown, fallback: string) =>
  isOrpcError(cause) && cause.defined && cause.message.length > 0 ? cause.message : fallback;
