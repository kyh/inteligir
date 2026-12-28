import fs from "node:fs";
import path from "node:path";

import { RefusalError } from "../refusal-error.ts";
import type { VaultFiles } from "../vault/vault-files.ts";
import { createGit, GitError } from "./git.ts";

/** Tells a change the sync client brought from one made here, whatever an assistant calls itself. */
const SYNC = { email: "sync@vault.invalid", name: "Obsidian" };
const HERE_EMAIL = "here@vault.invalid";

export const HISTORY_BRANCH = "main";

/** GitHub refuses a push that holds a file past 100 MB, so none that large is ever recorded. */
const FILE_MAX_BYTES = 95 * 1024 * 1024;

const FIELD = "\u001F";

const EXCLUDED = [".trash/", ".obsidian/workspace*.json", ".sync.lock", ".DS_Store"];

const VERSION = /^(?:HEAD|[\da-f]{7,40})$/u;

interface Version {
  readonly version: string;
  readonly at: string;
  readonly by: string;
  readonly change: string;
}

interface Change {
  /** Who made it here, or null when the sync client brought it from another device. */
  readonly by: string | null;
  readonly what: string;
}

const signedBy = ({ email, name }: { email: string; name: string }) => ({
  GIT_AUTHOR_EMAIL: email,
  GIT_AUTHOR_NAME: name,
  GIT_COMMITTER_EMAIL: email,
  GIT_COMMITTER_NAME: name,
});

const escapeIgnored = (vaultPath: string) =>
  vaultPath.replaceAll(/[\\*?[\]!# ]/gu, String.raw`\$&`);

const checkVersion = (version: string) => {
  if (!VERSION.test(version)) {
    throw new RefusalError(`"${version}" isn't a version. List the versions and copy one.`);
  }

  return version;
};

/** Every state the vault was in, kept in a git repository beside it. */
export const createHistory = async ({
  commandPath,
  files,
  gitDir,
  root,
}: {
  commandPath: string;
  files: VaultFiles;
  gitDir: string;
  root: string;
}) => {
  const git = createGit({ commandPath, gitDir, workTree: root });

  if (!fs.existsSync(path.join(gitDir, "HEAD"))) {
    fs.mkdirSync(gitDir, { recursive: true });
    await git.run(["init", "--quiet", `--initial-branch=${HISTORY_BRANCH}`]);
  }

  // Each version is on the disk itself before it counts, so a machine that stops short keeps it.
  await git.run(["config", "core.fsync", "all"]);

  // A machine stopped mid-command leaves its lock behind, and no other process uses this repository.
  fs.rmSync(path.join(gitDir, "index.lock"), { force: true });
  fs.mkdirSync(path.join(gitDir, "info"), { recursive: true });
  // The bytes as they are: no line ending is rewritten on the way in or back out.
  fs.writeFileSync(path.join(gitDir, "info/attributes"), "* -text -filter -diff\n");

  const head = async () => {
    try {
      const named = await git.text(["rev-parse", "--verify", "--quiet", "HEAD"]);

      return named.trim();
    } catch (error) {
      if (error instanceof GitError && error.exitCode === 1) {
        return null;
      }

      throw error;
    }
  };

  const writeExcluded = () => {
    const large = files
      .list()
      .filter((file) => file.bytes > FILE_MAX_BYTES)
      .map((file) => `/${escapeIgnored(file.path)}`);

    fs.writeFileSync(path.join(gitDir, "info/exclude"), `${[...EXCLUDED, ...large].join("\n")}\n`);
  };

  const bytesAt = async (version: string, vaultPath: string) => {
    try {
      return await git.run(["cat-file", "blob", `${checkVersion(version)}:${vaultPath}`]);
    } catch (error) {
      if (error instanceof GitError) {
        throw new RefusalError(
          `Version ${version} doesn't hold "${vaultPath}". List its versions: the one before it was deleted or moved holds it.`,
        );
      }

      throw error;
    }
  };

  return {
    /** Puts the fetched history under this one, whose newest state stays the newest. */
    async adoptFetched() {
      if ((await head()) === null) {
        await git.run(["update-ref", `refs/heads/${HISTORY_BRANCH}`, "FETCH_HEAD"]);
        await git.run(["read-tree", "HEAD"]);

        return;
      }

      await git.run(
        [
          "merge",
          "--quiet",
          "--strategy=ours",
          "--allow-unrelated-histories",
          "--no-gpg-sign",
          "-m",
          "Carry on from the backup",
          "FETCH_HEAD",
        ],
        { env: signedBy(SYNC) },
      );
    },

    bytesAt,

    git,

    head,

    /** The paths the newest state holds. */
    async heldPaths() {
      if ((await head()) === null) {
        return new Set<string>();
      }

      const listed = await git.text(["ls-tree", "-r", "-z", "--name-only", "HEAD"]);

      return new Set(listed.split("\0").filter((vaultPath) => vaultPath !== ""));
    },

    /** Records the vault as it is now. Answers the new version, or null when nothing changed. */
    async record({ by, what }: Change) {
      writeExcluded();
      await git.run(["add", "--all", "--", "."]);

      const staged = await git.run(["diff", "--cached", "--name-only", "-z"]);

      if (staged.length === 0) {
        return null;
      }

      const person =
        by === null
          ? SYNC
          : { email: HERE_EMAIL, name: by.replaceAll(/[<>\p{Cc}]/gu, "").trim() || "Unnamed" };

      await git.run(["commit", "--quiet", "--no-gpg-sign", "--cleanup=verbatim", "-m", what], {
        env: signedBy(person),
      });

      return await head();
    },

    /** Whether the last thing that happened to a path was done here, not brought by the sync client. */
    async lastChangedHere(vaultPath: string) {
      if ((await head()) === null) {
        return false;
      }

      const email = await git.text([
        "--literal-pathspecs",
        "log",
        "--max-count=1",
        "--format=%ae",
        "HEAD",
        "--",
        vaultPath,
      ]);

      return email.trim() === HERE_EMAIL;
    },

    /** What changes to take the vault back to a version: bytes to put back, and paths to remove. */
    async stepsTo(version: string) {
      let listed: string;

      try {
        listed = await git.text([
          "diff",
          "--name-status",
          "--no-renames",
          "-z",
          "HEAD",
          checkVersion(version),
          "--",
        ]);
      } catch (error) {
        if (error instanceof GitError) {
          throw new RefusalError(`There is no version ${version}.`);
        }

        throw error;
      }

      const parts = listed.split("\0").filter((part) => part !== "");
      const restored: string[] = [];
      const removed: string[] = [];

      for (let index = 0; index + 1 < parts.length; index += 2) {
        const vaultPath = parts[index + 1] ?? "";
        (parts[index] === "D" ? removed : restored).push(vaultPath);
      }

      return { removed, restored };
    },

    /** The versions of one file, or of the whole vault, newest first. */
    async versions(vaultPath: string | null, limit: number) {
      if ((await head()) === null) {
        return [] satisfies Version[];
      }

      const logged = await git.text([
        "--literal-pathspecs",
        "log",
        // An adopted backup is the second parent of a merge, which a log of one file would skip.
        "--full-history",
        `--max-count=${String(limit)}`,
        `--format=%h${FIELD}%aI${FIELD}%an${FIELD}%s`,
        "HEAD",
        "--",
        ...(vaultPath === null ? [] : [vaultPath]),
      ]);

      return logged
        .split("\n")
        .filter((line) => line !== "")
        .map((line) => {
          const [version = "", at = "", by = "", change = ""] = line.split(FIELD);

          return { at, by, change, version } satisfies Version;
        });
    },

    /** Whether what was fetched last is a history of this kind, and not a repository of code. */
    async wroteFetched() {
      const email = await git.text(["log", "--max-count=1", "--format=%ce", "FETCH_HEAD"]);

      return [HERE_EMAIL, SYNC.email].includes(email.trim());
    },
  };
};

export type History = Awaited<ReturnType<typeof createHistory>>;
