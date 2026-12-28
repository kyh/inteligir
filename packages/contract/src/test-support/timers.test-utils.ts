import { setTimeout } from "node:timers/promises";

interface WaitForOptions {
  readonly interval?: number;
  readonly timeout?: number;
}

/** Runs `check` until it stops throwing, and throws its last error once `timeout` passes. */
export const waitFor = async <T>(
  check: () => T | Promise<T>,
  { interval = 50, timeout = 1000 }: WaitForOptions = {},
) => {
  const deadline = performance.now() + timeout;

  // oxlint-disable-next-line landmines/no-unsignaled-poll -- `check` reads another process, which signals nothing
  for (;;) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- each try waits for the last
      return await check();
    } catch (error) {
      if (performance.now() >= deadline) {
        throw error;
      }
    }

    // oxlint-disable-next-line no-await-in-loop -- each try waits for the last
    await setTimeout(interval);
  }
};
