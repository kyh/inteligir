import { ORPCError } from "@orpc/client";
import { error, oc } from "@orpc/contract";

export const isOrpcError = (cause: unknown): cause is ORPCError<string, unknown> =>
  cause instanceof ORPCError;

export const UnauthorizedError = error("UNAUTHORIZED", {
  message: "You're signed out. Sign in again.",
});

export const signedBase = oc.errors({ [UnauthorizedError.code]: UnauthorizedError });
