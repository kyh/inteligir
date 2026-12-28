import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { text as read } from "node:stream/consumers";

import type { ObsidianSignIn, SyncMode } from "@repo/contract/rpc/vault-contract";
import { z } from "zod";

import { RefusalError } from "../refusal-error.ts";

const COMMAND_MAX_MS = 120_000;

/** Every kind of attachment, so what the client holds is the whole vault and a missing file means one thing. */
const EVERY_FILE_TYPE = "image,audio,video,pdf,unsupported";

const configSchema = z.object({
  syncMode: z.string().optional(),
  vaultId: z.string(),
  vaultName: z.string(),
  vaultPath: z.string(),
});

const vaultListSchema = z.object({
  shared: z.array(z.object({ id: z.string(), name: z.string() })),
  vaults: z.array(z.object({ id: z.string(), name: z.string() })),
});

const serverFileSchema = z.object({
  deleted: z.boolean().optional(),
  folder: z.boolean().optional(),
  path: z.string(),
});

export type ServerFile = z.infer<typeof serverFileSchema>;

interface Finished {
  readonly code: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

const ignore = () => {
  // Nothing to do.
};

/** The sentence in what the command printed, without its own prefix, the error's class or the stack. */
export const reasonOf = (stderr: string) => {
  const first = stderr
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line !== "");

  const reason =
    first?.replace(/^[\w ]*failed:\s*/iu, "").replace(/^(?:\w*Error|\w+ \[\w*Error\]):\s*/u, "") ??
    "";

  return reason === "" ? "Obsidian's sync client gave no reason." : reason;
};

/**
 * Obsidian's own command, `ob`, run as another process. It gets an environment of its own: nothing
 * this engine is trusted with is handed to it.
 */
export const createObsidianClient = ({
  commandPath,
  configHome,
  obPath,
  vaultRoot,
}: {
  commandPath: string;
  configHome: string;
  obPath: string;
  vaultRoot: string;
}) => {
  const home = path.join(configHome, "obsidian-headless");
  const syncHome = path.join(home, "sync");

  const start = (args: readonly string[]) =>
    spawn(process.execPath, [obPath, ...args], {
      cwd: configHome,
      env: { HOME: configHome, PATH: commandPath, XDG_CONFIG_HOME: configHome },
      stdio: ["pipe", "pipe", "pipe"],
    });

  /** The command reads one hidden answer from its input to the end, so a password never sits in a process list. */
  const run = async (args: readonly string[], input = ""): Promise<Finished> => {
    const child = start(args);

    const tooLong = setTimeout(() => {
      child.kill("SIGKILL");
    }, COMMAND_MAX_MS);

    const closed = once(child, "close");
    // The command may end without reading its input.
    child.stdin.on("error", ignore);
    child.stdin.end(input);

    try {
      const [stdout, stderr] = await Promise.all([read(child.stdout), read(child.stderr)]);
      await closed;

      return { code: child.exitCode, stderr, stdout };
    } finally {
      clearTimeout(tooLong);
    }
  };

  const must = async (args: readonly string[], input?: string) => {
    const finished = await run(args, input);

    if (finished.code !== 0) {
      throw new RefusalError(reasonOf(finished.stderr));
    }

    return finished.stdout;
  };

  const vault = () => {
    if (!fs.existsSync(syncHome)) {
      return null;
    }

    for (const id of fs.readdirSync(syncHome)) {
      const file = path.join(syncHome, id, "config.json");

      if (fs.existsSync(file)) {
        const config = configSchema.parse(JSON.parse(fs.readFileSync(file, "utf-8")));

        if (path.resolve(config.vaultPath) === path.resolve(vaultRoot)) {
          return {
            id: config.vaultId,
            // The client writes no mode when it syncs both ways.
            mode:
              (config.syncMode ?? "bidirectional") === "bidirectional" ? "two-way" : "read-only",
            name: config.vaultName,
          } satisfies { id: string; mode: SyncMode; name: string };
        }
      }
    }

    return null;
  };

  const statePath = (id: string) => path.join(syncHome, id, "state.db");

  return {
    /** Forgets what was synced, so the next start downloads the whole vault again. */
    forgetSynced() {
      const chosen = vault();

      if (chosen !== null) {
        for (const suffix of ["", "-shm", "-wal"]) {
          fs.rmSync(`${statePath(chosen.id)}${suffix}`, { force: true });
        }
      }
    },

    async listVaults() {
      const listed = vaultListSchema.parse(JSON.parse(await must(["sync-list-remote", "--json"])));

      return [...listed.vaults, ...listed.shared];
    },

    /** What the client believes Obsidian's servers hold. Read only while it isn't running. */
    serverFiles() {
      const chosen = vault();

      if (chosen === null || !fs.existsSync(statePath(chosen.id))) {
        return [] satisfies ServerFile[];
      }

      const state = new DatabaseSync(statePath(chosen.id));

      try {
        return state
          .prepare("SELECT data FROM server_files")
          .all()
          .map((row) => serverFileSchema.parse(JSON.parse(z.string().parse(row.data))));
      } finally {
        state.close();
      }
    },

    async setMode(mode: SyncMode) {
      await must([
        "sync-config",
        "--path",
        vaultRoot,
        "--mode",
        mode === "two-way" ? "bidirectional" : "pull-only",
        "--conflict-strategy",
        "merge",
        "--file-types",
        EVERY_FILE_TYPE,
      ]);
    },

    async setUp(vaultId: string, encryptionPassword: string) {
      await must(
        ["sync-setup", "--vault", vaultId, "--path", vaultRoot, "--device-name", "Inteligir"],
        encryptionPassword,
      );
    },

    async signIn(email: string, password: string, code: string): Promise<ObsidianSignIn> {
      const finished = await run(
        ["login", "--email", email, ...(code === "" ? [] : ["--mfa", code])],
        password,
      );

      if (finished.stdout.includes("Logged in as")) {
        return { kind: "signed-in" };
      }

      // Asked for a second factor, the command waits for an input that already ended, and exits.
      return finished.stderr.includes("Login failed")
        ? { kind: "refused", message: reasonOf(finished.stderr) }
        : { kind: "needs-code" };
    },

    /**
     * Ends a client whose engine died without it. Two over one folder would take each other's
     * changes for the person's.
     */
    async endStrays() {
      const child = spawn("ps", ["-eo", "pid=,args="], { env: { PATH: commandPath } });
      const closed = once(child, "close");
      const listed = await read(child.stdout);
      await closed;

      for (const line of listed.split("\n")) {
        const [pid = ""] = line.trim().split(/\s+/u);

        if (line.includes(`sync --path ${vaultRoot} --continuous`) && pid !== "") {
          process.kill(Number(pid), "SIGKILL");
        }
      }
    },

    signedIn: () => fs.existsSync(path.join(home, "auth_token")),

    startSync: () => start(["sync", "--path", vaultRoot, "--continuous"]),

    vault,
  };
};

export type ObsidianClient = ReturnType<typeof createObsidianClient>;
