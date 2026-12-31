import { Keymap } from "obsidian";
import type { App } from "obsidian";

import { say } from "./say.ts";

/** What a note is called in Obsidian: its file's name alone. */
export const noteName = (path: string) =>
  path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/iu, "");

/** Opens a note the site named, in a new tab when the person held the key for one. */
export const openNote = async (app: App, path: string, event?: KeyboardEvent | MouseEvent) => {
  // WARNING: Obsidian makes an empty note of a link to one that isn't there.
  if (app.vault.getFileByPath(path) === null) {
    say(`“${noteName(path)}” isn't on this device yet. Sync, then try again.`);

    return;
  }

  await app.workspace.openLinkText(path, "", event !== undefined && Keymap.isModEvent(event));
};
