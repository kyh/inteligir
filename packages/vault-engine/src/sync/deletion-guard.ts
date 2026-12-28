import fs from "node:fs";

import type { History } from "../history/history.ts";
import { resolveInVault } from "../vault/note-path.ts";
import type { VaultFiles } from "../vault/vault-files.ts";
import type { ServerFile } from "./obsidian-client.ts";

/**
 * The sync client takes a file that is on Obsidian's servers and not on this disk for one deleted
 * here, and deletes it from every device. Before it starts, each such file that nobody deleted
 * through this server is put back from the history.
 *
 * Answers the ones the history doesn't hold: only the person can say what to do about those.
 */
export const putBackMissing = async ({
  files,
  history,
  root,
  serverFiles,
}: {
  files: VaultFiles;
  history: History;
  root: string;
  serverFiles: readonly ServerFile[];
}) => {
  // The client syncs no hidden file, so a row for one deletes nothing.
  const live = serverFiles.filter((file) => file.deleted !== true && !file.path.startsWith("."));

  for (const folder of live.filter((file) => file.folder === true)) {
    fs.mkdirSync(resolveInVault(root, folder.path), { recursive: true });
  }

  const missing = live.filter((file) => file.folder !== true && !files.exists(file.path));
  const held = missing.length === 0 ? new Set<string>() : await history.heldPaths();
  const restored: string[] = [];
  const unknown: string[] = [];

  for (const { path } of missing) {
    if (held.has(path)) {
      files.put(path, await history.bytesAt("HEAD", path));
      restored.push(path);
      continue;
    }

    if (!(await history.lastChangedHere(path))) {
      unknown.push(path);
    }
  }

  return { restored, unknown };
};
