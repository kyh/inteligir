import { logORPCError } from "@repo/service/log-orpc-errors";

/** A handler's client interceptor that logs a call that broke, then rethrows what broke it. */
export const logUnexpectedErrors = async <T>({
  next,
  path,
}: {
  next: () => Promise<T>;
  path: readonly string[];
}) => {
  try {
    return await next();
  } catch (error) {
    logORPCError("rpc-failed", path, error);

    throw error;
  }
};
