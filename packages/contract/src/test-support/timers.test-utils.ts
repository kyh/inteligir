import { mock } from "node:test";
import { setImmediate, setTimeout } from "node:timers/promises";

/**
 * Moves node's mocked clock on by `ms`, letting the promise jobs queued before and by the timers
 * it fires run, as a real event loop would. `mock.timers.tick` alone is synchronous: a timer whose
 * callback awaits would otherwise resume only after the test's next await. `node:timers/promises`
 * stays on the real clock under `mock.timers.enable()`.
 */
export const advanceTimers = async (ms: number) => {
  await setImmediate();
  mock.timers.tick(ms);
  await setImmediate();
};

interface WaitForOptions {
  readonly interval?: number;
  readonly timeout?: number;
}

/**
 * Runs `check` until it stops throwing, on the real clock whatever a suite has mocked, and throws
 * its last error once `timeout` passes.
 */
export const waitFor = async <T>(
  check: () => T | Promise<T>,
  { interval = 50, timeout = 1000 }: WaitForOptions = {},
) => {
  const deadline = performance.now() + timeout;

  for (;;) {
    try {
      return await check();
    } catch (error) {
      if (performance.now() >= deadline) {
        throw error;
      }
    }

    await setTimeout(interval);
  }
};
