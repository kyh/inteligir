import type { ContractClient } from "@repo/contract";
import { isORPCError } from "@repo/contract/client/orpc-error";

import { conflictName } from "./conflict-name.ts";
import { mergeNotes } from "./merge-notes.ts";

const TRIES = 5;

interface ReadNote {
  readonly text: string;
  readonly version: string;
}

/**
 * Saves a note edited outside Obsidian, such as on a page. What changed elsewhere since it was
 * opened is merged as on a device, and when both changed the same lines the edit is kept as a note
 * of its own. Answers where the edit is.
 */
export const saveEdit = async (
  site: Pick<ContractClient["vault"]["notes"], "create" | "read" | "save">,
  { edited, from, opened, path }: { edited: string; from: string; opened: ReadNote; path: string },
) => {
  let base = opened;
  // WARNING: a text field turns every line end into a plain one, which would change each line.
  let text = opened.text.includes("\r\n") ? edited.replaceAll(/\r?\n/gu, "\r\n") : edited;

  for (let tries = 0; tries < TRIES; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each try builds on what the last one found
    const { version } = await site.save({ path, text, version: base.version });

    if (version !== null) {
      return { kept: "here", path } as const;
    }

    // oxlint-disable-next-line no-await-in-loop -- each try builds on what the last one found
    const there = await site.read({ path });

    const merged =
      there.next === null
        ? mergeNotes(path, { before: base.text, here: text, there: there.text })
        : null;

    if (merged === null) {
      break;
    }

    base = there;
    text = merged;
  }

  for (let count = 1; ; count += 1) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- a name is tried once the one before it was taken
      const made = await site.create({ path: conflictName(path, from, count), text });

      return { kept: "beside", path: made.path } as const;
    } catch (error) {
      if (!isORPCError(error) || !error.defined || count === TRIES) {
        throw error;
      }
    }
  }
};
