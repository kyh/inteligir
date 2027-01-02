import { NOTES_PATH } from "@repo/contract/paths";

const MARKDOWN = /\.md$/iu;

/** Where a note is on this site. */
export const noteAddress = (path: string) =>
  `${NOTES_PATH}/${path.split("/").map(encodeURIComponent).join("/")}`;

/** A note's name and the folder it is in, as Obsidian shows them. */
export const noteNames = (path: string) => {
  const at = path.lastIndexOf("/");

  return { folder: path.slice(0, Math.max(0, at)), name: path.slice(at + 1).replace(MARKDOWN, "") };
};
