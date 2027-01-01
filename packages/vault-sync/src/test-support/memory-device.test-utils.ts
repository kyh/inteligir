import type { Agreed, DeviceFiles, DeviceMemory, FileStat, Progress } from "../device-ports.ts";
import { decode, encode } from "../file-text.ts";

/**
 * A device's disk and memory, held in this process. What `beforeNextWrite` is given runs once, just
 * before the next write: what the person types at the worst moment.
 */
export const memoryDevice = () => {
  const disk = new Map<string, FileStat & { content: Uint8Array }>();
  const trashed: string[] = [];
  let clock = Date.parse("2026-01-01T00:00:00Z");

  const agreed = new Map<string, Agreed>();
  const texts = new Map<string, string>();
  let progress: Progress = { cursor: 0, stuck: [] };
  let beforeWrite: (() => void) | null = null;

  const put = (path: string, content: Uint8Array) => {
    clock += 1000;
    disk.set(path, { bytes: content.length, content, modified: clock });
  };

  const textAt = (path: string) => {
    const file = disk.get(path);

    return file === undefined ? null : decode(file.content);
  };

  const files: DeviceFiles = {
    list: () => new Map(disk),
    read: async (path) => await Promise.resolve(disk.get(path)?.content ?? null),
    rename: async (from, to) => {
      const file = disk.get(from);

      if (file === undefined || disk.has(to)) {
        throw new Error("can't rename");
      }

      disk.delete(from);
      disk.set(to, file);
      await Promise.resolve();
    },
    stat: async (path) => await Promise.resolve(disk.get(path) ?? null),
    trash: async (path) => {
      disk.delete(path);
      trashed.push(path);
      await Promise.resolve();
    },
    writeBytes: async (path, bytes, expected) => {
      const meanwhile = beforeWrite;
      beforeWrite = null;
      meanwhile?.();
      const free = disk.get(path)?.modified === expected?.modified;

      if (free) {
        put(path, bytes);
      }

      return await Promise.resolve(free);
    },
    writeText: async (path, text, expected) => {
      const meanwhile = beforeWrite;
      beforeWrite = null;
      meanwhile?.();
      const free = textAt(path) === expected;

      if (free) {
        put(path, encode(text));
      }

      return await Promise.resolve(free);
    },
  };

  const memory: DeviceMemory = {
    forget: async (path) => {
      agreed.delete(path);
      texts.delete(path);
      await Promise.resolve();
    },
    keep: async (path, next, text) => {
      agreed.set(path, next);

      if (text !== undefined) {
        texts.set(path, text);
      }

      await Promise.resolve();
    },
    load: async () => await Promise.resolve({ agreed: new Map(agreed), progress }),
    saveProgress: async (next) => {
      progress = next;
      await Promise.resolve();
    },
    textOf: async (path) => await Promise.resolve(texts.get(path) ?? null),
  };

  return {
    beforeNextWrite: (meanwhile: () => void) => {
      beforeWrite = meanwhile;
    },
    files,
    memory,
    paths: () => [...disk.keys()].toSorted(),
    remove: (path: string) => disk.delete(path),
    text: textAt,
    trashed,
    write: (path: string, text: string) => {
      put(path, encode(text));
    },
    writeBytes: put,
  };
};
