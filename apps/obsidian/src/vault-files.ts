import type { DeviceFiles } from "@repo/vault-sync/device-ports";
import type { App } from "obsidian";

const withoutMark = (text: string) => text.replace(/^\uFEFF/u, "");

const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf("/")));

/** The files Obsidian shows, so none of its settings and nothing in a hidden folder. */
export const vaultFiles = ({ fileManager, vault }: App) => {
  const makeFolder = async (path: string) => {
    if (path === "" || vault.getFolderByPath(path) !== null || (await vault.adapter.exists(path))) {
      return;
    }

    await makeFolder(folderOf(path));
    await vault.createFolder(path);
  };

  return {
    list: () =>
      new Map(
        vault
          .getFiles()
          .map(({ path, stat }) => [path, { bytes: stat.size, modified: stat.mtime }]),
      ),

    read: async (path) => {
      const file = vault.getFileByPath(path);

      return file === null ? null : new Uint8Array(await vault.readBinary(file));
    },

    rename: async (from, to) => {
      const file = vault.getFileByPath(from);

      if (file !== null) {
        await vault.rename(file, to);
      }
    },

    stat: async (path) => {
      const stat = await vault.adapter.stat(path);

      return stat === null ? null : { bytes: stat.size, modified: stat.mtime };
    },

    trash: async (path) => {
      const file = vault.getFileByPath(path);

      if (file !== null) {
        await fileManager.trashFile(file);
      }
    },

    writeBytes: async (path, bytes, expected) => {
      const file = vault.getFileByPath(path);
      const data = new Uint8Array(bytes).buffer;

      if (file === null || expected === null) {
        if (expected !== null || (await vault.adapter.exists(path))) {
          return false;
        }

        await makeFolder(folderOf(path));
        await vault.createBinary(path, data);

        return true;
      }

      const stat = await vault.adapter.stat(path);

      if (stat?.mtime !== expected.modified || stat.size !== expected.bytes) {
        return false;
      }

      await vault.modifyBinary(file, data);

      return true;
    },

    writeText: async (path, text, expected) => {
      const file = vault.getFileByPath(path);

      if (file === null || expected === null) {
        if (expected !== null || (await vault.adapter.exists(path))) {
          return false;
        }

        await makeFolder(folderOf(path));
        await vault.create(path, text);

        return true;
      }

      let written = false;

      await vault.process(file, (current) => {
        // WARNING: Obsidian may read a file without its byte order mark, which `expected` has.
        written = withoutMark(current) === withoutMark(expected);

        return written ? text : current;
      });

      return written;
    },
  } satisfies DeviceFiles;
};
