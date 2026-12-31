import { Notice } from "obsidian";

/** Tells the person something, in the corner of Obsidian's window. */
export const say = (text: string) => new Notice(text);
