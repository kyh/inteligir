import type { FileKind } from "@repo/contract/files/file-kind";
import type { FolderNode } from "@repo/contract/workspace/folder-tree";
import { db } from "@repo/db/drizzle-client";

import { agentEnabled, filingRulesFor } from "../agent/agent-preference.ts";
import { listingScopes } from "../workspace/workspace-listing.ts";
import { askFiling } from "./filing-ask.ts";
import type { FilingAnswer, FilingAsk } from "./filing-ask.ts";

const pathsOf = (folders: readonly FolderNode[]) => {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));

  const pathOf = (folder: FolderNode) => {
    const names: string[] = [];
    const seen = new Set<string>();

    for (
      let at: FolderNode | undefined = folder;
      at !== undefined && !seen.has(at.id);
      at = at.parentId === null ? undefined : byId.get(at.parentId)
    ) {
      seen.add(at.id);
      names.unshift(at.title.replaceAll("/", "-"));
    }

    return names.join("/");
  };

  return new Map(folders.map((folder) => [pathOf(folder), folder.id])) satisfies ReadonlyMap<
    string,
    string
  >;
};

type Filer = (ask: FilingAsk) => Promise<FilingAnswer | null>;

interface FilingSubject {
  readonly kind: FileKind;
  readonly text: string;
  readonly title: string;
  readonly url: string | null;
}

const filingOf = async (accountId: string, subject: FilingSubject, filer: Filer) => {
  const scopes = await listingScopes(db, accountId);
  const folders = pathsOf(scopes.folders);

  const answer = await filer({
    folders: [...folders.keys()],
    rules: await filingRulesFor(accountId),
    text: subject.text,
    title: subject.title,
    url: subject.url,
  });

  return answer === null || answer.folder === null ? null : (folders.get(answer.folder) ?? null);
};

const NO_SUGGESTION = { parentId: null };

export const suggestFiling = async (
  accountId: string,
  subject: FilingSubject,
  filer: Filer = askFiling,
) => {
  if (!(await agentEnabled(accountId))) {
    return NO_SUGGESTION;
  }

  try {
    return { parentId: await filingOf(accountId, subject, filer) };
  } catch (error) {
    console.warn({ error: String(error), event: "filing-suggestion-failed" });

    return NO_SUGGESTION;
  }
};
