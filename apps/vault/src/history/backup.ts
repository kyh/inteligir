import { GitError } from "./git.ts";
import { HISTORY_BRANCH } from "./history.ts";
import type { History } from "./history.ts";

export interface BackupTarget {
  readonly url: string;
  readonly token: string | null;
}

export type BackupStatus =
  | { readonly kind: "off" }
  | { readonly kind: "on"; readonly lastPushedAt: Date | null; readonly problem: string | null };

/** Whether anyone can read the repository without signing in. Only GitHub's own https answers this. */
const isPublic = async (url: string) => {
  if (!url.startsWith("http")) {
    return false;
  }

  const answer = await fetch(`${url.replace(/\/$/u, "")}/info/refs?service=git-upload-pack`, {
    signal: AbortSignal.timeout(30_000),
  });

  await answer.body?.cancel();

  return answer.ok;
};

/** Pushes the history to a private repository elsewhere, so losing this disk loses nothing. */
export const createBackup = ({
  history,
  target,
}: {
  history: History;
  target: BackupTarget | null;
}) => {
  let lastPushedAt: Date | null = null;
  let problem: string | null = null;
  let running: Promise<void> | null = null;
  let again = false;

  const pushOnce = async (to: BackupTarget) => {
    try {
      if ((await history.head()) === null) {
        return;
      }

      // Asked before every push: a repository can be made public at any time.
      if (await isPublic(to.url)) {
        throw new Error("The backup repository is public. Make it private, and the backup starts.");
      }

      await history.git.run(["push", "--quiet", to.url, `${HISTORY_BRANCH}:${HISTORY_BRANCH}`], {
        token: to.token,
      });

      lastPushedAt = new Date();
      problem = null;
    } catch (error) {
      problem = error instanceof Error ? error.message : "The backup failed.";
      console.error("[backup] the push failed", { git: error instanceof GitError });
    }
  };

  const drain = async (to: BackupTarget) => {
    do {
      again = false;
      await pushOnce(to);
    } while (again);
  };

  return {
    /** Starts a push, or has the one running go once more when it ends. */
    async push() {
      if (target === null) {
        return;
      }

      if (running !== null) {
        again = true;
        await running;

        return;
      }

      running = drain(target);

      try {
        await running;
      } finally {
        running = null;
      }
    },

    /** On an empty disk, carries on from the history the backup holds. */
    async resume() {
      if (target === null || (await history.head()) !== null) {
        return false;
      }

      try {
        await history.git.run(["fetch", "--quiet", target.url, HISTORY_BRANCH], {
          token: target.token,
        });
      } catch (error) {
        // A new backup repository holds no branch yet, which is where every backup starts.
        if (error instanceof GitError && error.message.includes("couldn't find remote ref")) {
          return false;
        }

        throw error;
      }

      await history.git.run(["update-ref", `refs/heads/${HISTORY_BRANCH}`, "FETCH_HEAD"]);
      await history.git.run(["read-tree", "HEAD"]);

      return true;
    },

    status: () =>
      (target === null
        ? { kind: "off" }
        : { kind: "on", lastPushedAt, problem }) satisfies BackupStatus,
  };
};
