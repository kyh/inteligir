import { mergeNotes } from "../merge-notes.ts";
import type { memoryDevice } from "./memory-device.test-utils.ts";

type Disk = Pick<ReturnType<typeof memoryDevice>, "paths" | "remove" | "text" | "write">;

/**
 * Another sync between two devices, such as Obsidian's own: each call makes them level, merging a
 * note both changed. `deleteHere` deletes on the device that runs ours, and tells it so.
 */
export const otherSync = ({
  deleteHere,
  here,
  there,
}: {
  deleteHere: (path: string) => Promise<void>;
  here: Disk;
  there: Disk;
}) => {
  const level = new Map<string, string>();

  const settle = (path: string) => {
    const before = level.get(path) ?? null;
    const ours = here.text(path);
    const theirs = there.text(path);

    if (ours === theirs || theirs === before || theirs === null) {
      return theirs === null && ours === before ? null : ours;
    }

    if (ours === before || ours === null) {
      return theirs;
    }

    const merged = mergeNotes(path, { before: before ?? "", here: ours, there: theirs });

    return merged ?? `${ours}\n${theirs}`;
  };

  return async () => {
    for (const path of new Set([...here.paths(), ...there.paths(), ...level.keys()])) {
      const text = settle(path);

      if (text !== null) {
        level.set(path, text);

        for (const device of [here, there]) {
          if (device.text(path) !== text) {
            device.write(path, text);
          }
        }

        continue;
      }

      level.delete(path);
      there.remove(path);

      if (here.text(path) !== null) {
        // oxlint-disable-next-line no-await-in-loop -- one note at a time, as syncs do
        await deleteHere(path);
      }
    }
  };
};
