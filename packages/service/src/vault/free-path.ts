import { RefusalError } from "./refusal-error.ts";

const foldersOf = (path: string) => {
  const segments = path.split("/").slice(0, -1);

  return segments.map((_, index) => segments.slice(0, index + 1).join("/"));
};

/** Where a new file goes: what is spelled, in the folders there are, if nothing is there yet. */
export const freePath = (spelled: string, taken: readonly string[]) => {
  const files = new Map(taken.map((path) => [path.toLowerCase(), path]));

  const folders = new Map(taken.flatMap(foldersOf).map((folder) => [folder.toLowerCase(), folder]));

  let folder = "";

  for (const segment of spelled.split("/").slice(0, -1)) {
    const next = folder === "" ? segment : `${folder}/${segment}`;
    const file = files.get(next.toLowerCase());

    if (file !== undefined) {
      throw new RefusalError(`"${file}" is a file, so nothing can go inside it.`);
    }

    folder = folders.get(next.toLowerCase()) ?? next;
  }

  const name = spelled.slice(spelled.lastIndexOf("/") + 1);
  const path = folder === "" ? name : `${folder}/${name}`;
  const file = files.get(path.toLowerCase());

  if (file !== undefined) {
    throw new RefusalError(`"${file}" already exists.`);
  }

  if (folders.has(path.toLowerCase())) {
    throw new RefusalError(`"${path}" already exists, as a folder.`);
  }

  return path;
};
