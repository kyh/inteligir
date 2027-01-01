import { Platform } from "obsidian";

const SHORT_MS = 2000;

/** Keeps a phone's screen on while `work` lasts: once it is dark, the phone stops Obsidian midway. */
export const keepAwake = async <T>(work: () => Promise<T>) => {
  const locks: Promise<WakeLockSentinel>[] = [];

  const waiting = window.setTimeout(() => {
    if (Platform.isMobile && "wakeLock" in navigator) {
      locks.push(navigator.wakeLock.request("screen"));
    }
  }, SHORT_MS);

  try {
    return await work();
  } finally {
    window.clearTimeout(waiting);

    // WARNING: a phone that saves its battery may refuse one, and that must not fail the work.
    for (const lock of await Promise.allSettled(locks)) {
      if (lock.status === "fulfilled") {
        void lock.value.release();
      }
    }
  }
};
