import type { V1Client } from "@repo/contract/rpc/v1-contract";

const FOUND_MAX = 20;

type PageInput = Parameters<V1Client["workspace"]["listing"]["page"]>[0];

/** Files whose title holds the words, in one folder or in all, for a relation's picker. */
export const findFiles = async (client: V1Client, words: string, folderId: string | null) => {
  const input: PageInput = {
    limit: FOUND_MAX,
    scope: folderId === null ? { kind: "all" } : { kind: "parent", parentId: folderId },
  };

  if (words !== "") {
    input.words = words;
  }

  const page = await client.workspace.listing.page(input);

  return page.files.map((file) => ({ id: file.id, title: file.card.title }));
};
