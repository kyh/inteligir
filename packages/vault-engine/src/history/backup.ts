import type { BackupState } from "@repo/contract/rpc/vault-contract";

import { GitError } from "./git.ts";
import { HISTORY_BRANCH } from "./history.ts";
import type { History } from "./history.ts";

export interface BackupTarget {
  readonly repository: string;
  readonly token: string | null;
}

const SOMETHING_ELSE =
  "That repository already holds something else. Use an empty one, or an earlier backup of this vault.";

/** Whether anyone can read the repository without signing in. Only GitHub's own https answers this. */
const isPublic = async (repository: string) => {
  if (!repository.startsWith("http")) {
    return false;
  }

  const answer = await fetch(`${repository}/info/refs?service=git-upload-pack`, {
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
  target: () => BackupTarget | null;
}) => {
  let lastPushedAt: Date | null = null;
  let problem: string | null = null;
  let running: Promise<void> | null = null;
  let again = false;

  /** Whether the repository holds a branch, which is then fetched. A new one holds none. */
  const fetchBranch = async ({ repository, token }: BackupTarget) => {
    try {
      await history.git.run(["fetch", "--quiet", repository, HISTORY_BRANCH], { token });

      return true;
    } catch (error) {
      if (error instanceof GitError && error.message.includes("couldn't find remote ref")) {
        return false;
      }

      throw error;
    }
  };

  const pushOnce = async (to: BackupTarget) => {
    try {
      if ((await history.head()) === null) {
        return;
      }

      // Asked before every push: a repository can be made public at any time.
      if (await isPublic(to.repository)) {
        throw new Error("The backup repository is public. Make it private, and the backup starts.");
      }

      await history.git.run(
        ["push", "--quiet", to.repository, `${HISTORY_BRANCH}:${HISTORY_BRANCH}`],
        { token: to.token },
      );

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
    /** Carries on from the history an earlier backup holds. Answers why it can't, or null. */
    async adopt(from: BackupTarget) {
      lastPushedAt = null;
      problem = null;

      if (!(await fetchBranch(from))) {
        return null;
      }

      if (!(await history.wroteFetched())) {
        return SOMETHING_ELSE;
      }

      await history.adoptFetched();

      return null;
    },

    /** Starts a push, or has the one running go once more when it ends. */
    async push() {
      const to = target();

      if (to === null) {
        return;
      }

      if (running !== null) {
        again = true;
        await running;

        return;
      }

      running = drain(to);

      try {
        await running;
      } finally {
        running = null;
      }
    },

    status() {
      const to = target();

      return (
        to === null
          ? { kind: "off" }
          : {
              kind: "on",
              lastPushedAt: lastPushedAt?.toISOString() ?? null,
              problem,
              repository: to.repository,
            }
      ) satisfies BackupState;
    },
  };
};
