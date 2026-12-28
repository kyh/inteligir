import fs from "node:fs";

import { z } from "zod";

import type { DiskFile } from "../disk-file.ts";
import { resolveInVault } from "../vault/note-path.ts";
import type { VaultFiles } from "../vault/vault-files.ts";
import type { ServerFile } from "./obsidian-client.ts";

const pathsSchema = z.array(z.string());

/**
 * The sync client takes a file that is on Obsidian's servers and not on this disk for one deleted
 * here, and deletes it from every device. This tells a file deleted through the engine from one
 * that went missing by itself.
 */
export const createDeletionGuard = ({
  files,
  note,
  root,
}: {
  files: VaultFiles;
  /** The paths deleted here that Obsidian may not know of yet. */
  note: DiskFile;
  root: string;
}) => {
  const expected = () => pathsSchema.parse(JSON.parse(note.read() ?? "[]"));

  return {
    /** Whether a file is missing that nobody deleted here. Puts back empty folders, which hold nothing to lose. */
    damaged(serverFiles: readonly ServerFile[]) {
      // The client syncs no hidden file, so a row for one deletes nothing.
      const live = serverFiles.filter(
        (file) => file.deleted !== true && !file.path.startsWith("."),
      );

      for (const folder of live.filter((file) => file.folder === true)) {
        fs.mkdirSync(resolveInVault(root, folder.path), { recursive: true });
      }

      const missing = live.filter((file) => file.folder !== true && !files.exists(file.path));
      const deletedHere = new Set(expected());
      const pending = missing.filter((file) => deletedHere.has(file.path));
      note.write(JSON.stringify(pending.map((file) => file.path)));

      return pending.length < missing.length;
    },

    /** Called once a file is deleted or moved away here. */
    expect(vaultPath: string) {
      note.write(JSON.stringify([...new Set([...expected(), vaultPath])]));
    },
  };
};
