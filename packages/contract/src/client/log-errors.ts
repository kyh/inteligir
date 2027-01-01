/**
 * A client interceptor that logs every failed call while `enabled` (a dev build), then rethrows it
 * unchanged, so queries and mutations still see the error. One given up on hasn't failed.
 */
export const logErrorsWhen =
  (enabled: boolean) =>
  async <T>({ next }: { next: () => Promise<T> }) => {
    try {
      return await next();
    } catch (error) {
      if (enabled && !(error instanceof Error && error.name === "AbortError")) {
        console.error(error);
      }

      throw error;
    }
  };
