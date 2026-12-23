import type { UnsyncedMark } from "@repo/editor/host-io";

import { newId } from "./new-id.ts";

const PREFIX = "inteligir:unsynced-note:";

// Marks a full browser storage refused, kept for as long as this tab is open.
const refused = new Set<string>();

const idOf = (key: string) => key.slice(PREFIX.length).split(":", 1);

const keptKeys = () => Object.keys(window.localStorage).filter((key) => key.startsWith(PREFIX));

/**
 * Marks one visit to a note while it holds typing only this browser has. Two tabs can edit one
 * note, and a save covers only what its own tab had read, so each visit has a mark of its own.
 */
export const markUnsyncedNote = (fileId: string) => {
  const own = `${PREFIX}${fileId}:${newId()}`;
  let edits = 0;

  // Typing an earlier visit left behind loads with the note, so this visit's save covers it too,
  // unless that visit has typed since and its mark has moved on.
  const earlier = new Map(
    keptKeys()
      .filter((key) => idOf(key).includes(fileId))
      .map((key) => [key, window.localStorage.getItem(key)] as const),
  );

  return {
    saved: () => {
      refused.delete(own);
      window.localStorage.removeItem(own);

      for (const [key, value] of earlier) {
        if (window.localStorage.getItem(key) === value) {
          window.localStorage.removeItem(key);
        }
      }

      earlier.clear();
    },
    typed: () => {
      edits += 1;

      try {
        window.localStorage.setItem(own, String(edits));
      } catch {
        refused.add(own);
      }
    },
  } satisfies UnsyncedMark;
};

export const unsyncedNotes = () => [...new Set([...keptKeys(), ...refused].flatMap(idOf))];

export const forgetUnsyncedNotes = () => {
  refused.clear();

  for (const key of keptKeys()) {
    window.localStorage.removeItem(key);
  }
};
