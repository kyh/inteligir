import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";

import type { SyncState } from "@repo/contract/rpc/vault-contract";

import type { DiskFile } from "../disk-file.ts";

export interface SyncTimings {
  /** The client says something every 30 seconds while it is well. */
  readonly quietMs: number;
  /** How long it gets to end by itself. It can ignore the request (obsidian-headless#25). */
  readonly graceMs: number;
  /** Past the 5 seconds its lock outlives it when it is killed. */
  readonly firstRetryMs: number;
  readonly lastRetryMs: number;
  /** Level with Obsidian's servers this long ago no longer counts as level. */
  readonly staleMs: number;
}

export const SYNC_TIMINGS: SyncTimings = {
  firstRetryMs: 6000,
  graceMs: 10_000,
  lastRetryMs: 300_000,
  quietMs: 600_000,
  staleMs: 300_000,
};

/** More deletions than this in an hour stop the sync before the rest go out. */
const DELETIONS_AN_HOUR = 20;

const HOUR_MS = 3_600_000;

const CATCHING_UP = { kind: "catching-up", problem: null } satisfies SyncState;

const LEVEL = "Fully synced";
const DELETING = "Deleting remote file ";

/**
 * Keeps Obsidian's client running: starts it, restarts it when it ends or goes quiet, and stops it
 * when it deletes more than anyone would by hand.
 */
export const createSyncSupervisor = ({
  onLevel,
  pauseNote,
  prepare,
  ready,
  startClient,
  timings,
}: {
  /** Called once a start, when the client is first level with Obsidian's servers. */
  onLevel: () => void;
  /** Why it is paused, kept on the disk: only the person ends a pause, never a restart. */
  pauseNote: DiskFile;
  /** Runs before each start, while the client is down. Answers why it must not start, or null. */
  prepare: () => Promise<string | null>;
  ready: () => boolean;
  startClient: () => ChildProcessWithoutNullStreams;
  timings: SyncTimings;
}) => {
  let status: SyncState = CATCHING_UP;
  let wanted = false;
  let child: ChildProcessWithoutNullStreams | null = null;
  let ended: Promise<null> = Promise.resolve(null);
  let quiet: NodeJS.Timeout | undefined;
  let retry: NodeJS.Timeout | undefined;
  let retryMs = timings.firstRetryMs;
  let lastSyncedAt: Date | null = null;
  let problem: string | null = null;
  let deletions: number[] = [];
  let levelSinceStart = false;

  const end = async () => {
    clearTimeout(quiet);
    clearTimeout(retry);
    const running = child;

    if (running !== null) {
      running.kill("SIGTERM");

      const kill = setTimeout(() => {
        running.kill("SIGKILL");
      }, timings.graceMs);

      await ended;
      clearTimeout(kill);
    }
  };

  const pause = (reason: string) => {
    wanted = false;
    clearTimeout(quiet);
    clearTimeout(retry);
    status = { kind: "paused", reason };
    pauseNote.write(reason);
    // No grace: whatever it would do next is what the pause is for.
    child?.kill("SIGKILL");
  };

  const listenAgain = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      problem = "Obsidian's client went quiet, so it was restarted.";
      child?.kill("SIGKILL");
    }, timings.quietMs);
  };

  const hear = (line: string) => {
    listenAgain();

    if (line === LEVEL) {
      lastSyncedAt = new Date();
      problem = null;
      retryMs = timings.firstRetryMs;

      if (wanted) {
        status = { kind: "synced" };

        if (!levelSinceStart) {
          levelSinceStart = true;
          onLevel();
        }
      }
    }

    if (line.startsWith(DELETING)) {
      const now = Date.now();
      deletions = [...deletions.filter((at) => at > now - HOUR_MS), now];

      if (deletions.length > DELETIONS_AN_HOUR) {
        pause(
          `Our copy deleted more than ${String(DELETIONS_AN_HOUR)} files from Obsidian within an hour, so it was stopped before the rest. Those files are kept in the earlier versions.`,
        );
      }
    }
  };

  const startLater = () => {
    if (wanted) {
      status = { kind: "catching-up", problem };
      retry = setTimeout(() => {
        void start();
      }, retryMs);
      retryMs = Math.min(retryMs * 2, timings.lastRetryMs);
    }
  };

  const run = () => {
    const running = startClient();
    child = running;
    levelSinceStart = false;
    status = { kind: "catching-up", problem };
    listenAgain();
    createInterface({ input: running.stdout }).on("line", hear);

    createInterface({ input: running.stderr }).on("line", (line) => {
      listenAgain();

      if (line.trim() !== "" && !/^\s/u.test(line)) {
        problem = line;
      }
    });

    const { promise, resolve } = Promise.withResolvers<null>();
    ended = promise;

    running.on("error", (error) => {
      problem = error.message;
    });

    running.on("close", () => {
      child = null;
      clearTimeout(quiet);
      resolve(null);
      startLater();
    });
  };

  const start = async () => {
    if (!ready()) {
      status = { kind: "not-set-up" };

      return;
    }

    const paused = pauseNote.read();

    if (paused !== null) {
      status = { kind: "paused", reason: paused };

      return;
    }

    wanted = true;
    status = { kind: "catching-up", problem };

    try {
      const blocked = await prepare();

      if (blocked !== null) {
        pause(blocked);

        return;
      }
    } catch (error) {
      problem = error instanceof Error ? error.message : "The check before syncing failed.";
      startLater();

      return;
    }

    // Stopped or started again while it prepared.
    if (wanted && child === null) {
      run();
    }
  };

  const restart = async () => {
    wanted = false;
    await end();
    deletions = [];
    retryMs = timings.firstRetryMs;
    problem = null;
    await start();
  };

  return {
    lastSyncedAt: () => lastSyncedAt,

    /** Starts it afresh, unless it is paused. */
    restart,

    /** The person's word to go on after a pause. */
    async resume() {
      pauseNote.remove();
      await restart();
    },

    status() {
      const behind =
        status.kind === "synced" && Date.now() - (lastSyncedAt?.getTime() ?? 0) > timings.staleMs;

      return (behind ? { kind: "catching-up", problem } : status) satisfies SyncState;
    },

    async stop() {
      wanted = false;
      await end();

      if (status.kind !== "paused") {
        status = CATCHING_UP;
      }
    },
  };
};

export type SyncSupervisor = ReturnType<typeof createSyncSupervisor>;
