import { contract } from "@repo/contract";
import { implement, ORPCError, os as builder } from "@orpc/server";

import type { Session } from "./auth/auth.ts";
import { readSession } from "./auth/auth.ts";

/** Headers keep context transport-independent; a supplied session avoids a second lookup. */
export const createORPCContext = async (opts: {
  headers: Headers;
  /** null means resolved and logged out; undefined triggers a lookup. */
  session?: Session | null;
}) => ({
  session: opts.session === undefined ? await readSession(opts.headers) : opts.session,
});

export type ORPCContext = Awaited<ReturnType<typeof createORPCContext>>;

/** Implements @repo/contract. `.use` on the implementer runs before input validation, so
 * anonymous callers get UNAUTHORIZED rather than BAD_REQUEST; `.use` on a procedure runs after it.
 * Feature routers are plain objects: `.router()` would re-apply implementer middleware. */
export const os = implement(contract).$context<ORPCContext>();

const base = builder.$context<ORPCContext>();

/** Pairs with `protectedBase`, which declares UNAUTHORIZED. Apply as `os.<feature>.use(requireSession)`. */
export const requireSession = base.middleware(async ({ context, next }) => {
  if (!context.session?.user) {
    throw new ORPCError("UNAUTHORIZED", { message: "You're signed out. Sign in again." });
  }

  return await next({
    context: {
      session: { ...context.session, user: context.session.user },
    },
  });
});
