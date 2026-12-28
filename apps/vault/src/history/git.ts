import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { z } from "zod";

const OUTPUT_MAX_BYTES = 256 * 1024 * 1024;

// oxlint-disable-next-line typescript/strict-void-return -- execFile answers the child it started, which promisify drops
const execute = promisify(execFile);

const failedSchema = z.object({
  // A word, such as ENOENT, when git never ran.
  code: z.number().nullable().catch(null),
  stderr: z.instanceof(Buffer),
});

export class GitError extends Error {
  override readonly name = "GitError";
  readonly exitCode: number | null;

  constructor(command: string, exitCode: number | null, stderr: string) {
    super(`git ${command}: ${stderr.trim() === "" ? `exit ${String(exitCode)}` : stderr.trim()}`);
    this.exitCode = exitCode;
  }
}

/** `Authorization` for GitHub over HTTPS, handed to git in its environment so no process list shows it. */
const authorizationEnv = (token: string | null) =>
  token === null
    ? {}
    : {
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "http.extraHeader",
        GIT_CONFIG_VALUE_0: `Authorization: Basic ${Buffer.from(`x-access-token:${token}`).toString("base64")}`,
      };

/**
 * git over a repository kept outside the vault, so no `.git` folder sits among the notes. Nothing of
 * the machine's own configuration, hooks or prompts reaches it.
 */
export const createGit = ({
  commandPath,
  gitDir,
  workTree,
}: {
  commandPath: string;
  gitDir: string;
  workTree: string;
}) => {
  const run = async (
    args: readonly string[],
    { env = {}, token = null }: { env?: Record<string, string>; token?: string | null } = {},
  ) => {
    try {
      const { stdout } = await execute(
        "git",
        ["--git-dir", gitDir, "--work-tree", workTree, "-c", "core.hooksPath=/dev/null", ...args],
        {
          cwd: workTree,
          encoding: "buffer",
          env: {
            GIT_CONFIG_GLOBAL: "/dev/null",
            GIT_CONFIG_NOSYSTEM: "1",
            GIT_TERMINAL_PROMPT: "0",
            HOME: gitDir,
            LC_ALL: "C",
            PATH: commandPath,
            ...authorizationEnv(token),
            ...env,
          },
          maxBuffer: OUTPUT_MAX_BYTES,
        },
      );

      return stdout;
    } catch (error) {
      const failed = failedSchema.parse(error);

      throw new GitError(args[0] ?? "", failed.code, failed.stderr.toString("utf-8"));
    }
  };

  const text = async (args: readonly string[]) => {
    const stdout = await run(args);

    return stdout.toString("utf-8");
  };

  return { run, text };
};
