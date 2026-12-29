import { oc } from "@orpc/contract";

/** A plain `throw new ORPCError` with a declared code is reported as defined, so implementations
 * need no `errors` helper. */
export const publicBase = oc.errors({
  BAD_REQUEST: { message: "The input failed validation" },
});

/** Implementers apply `os.<feature>.use(requireSession)`; the contract only declares the outcome. */
export const protectedBase = publicBase.errors({
  UNAUTHORIZED: { message: "You're signed out. Sign in again." },
});
