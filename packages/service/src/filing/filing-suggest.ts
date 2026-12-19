import { canHoldKind } from "@repo/contract/files/file-kind";
import type { FileKind } from "@repo/contract/files/file-kind";
import { db } from "@repo/db/drizzle-client";

import { agentEnabled, filingRulesFor } from "../agent/agent-preference.ts";
import { listingScopes } from "../workspace/workspace-listing.ts";
import { askFiling } from "./filing-ask.ts";
import type { FilingAnswer, FilingAsk } from "./filing-ask.ts";

interface Container {
  readonly id: string;
  readonly kind: "folder";
  readonly parentId: string | null;
  readonly title: string;
}

const pathsOf = (containers: readonly Container[], kind: FileKind) => {
  const byId = new Map(containers.map((container) => [container.id, container]));

  const pathOf = (container: Container) => {
    const names: string[] = [];
    const seen = new Set<string>();

    for (
      let at: Container | undefined = container;
      at !== undefined && !seen.has(at.id);
      at = at.parentId === null ? undefined : byId.get(at.parentId)
    ) {
      seen.add(at.id);
      names.unshift(at.title.replaceAll("/", "-"));
    }

    return names.join("/");
  };

  return new Map(
    containers.flatMap((container) =>
      canHoldKind(container.kind, kind) ? [[pathOf(container), container.id]] : [],
    ),
  ) satisfies ReadonlyMap<string, string>;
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
  const folders = pathsOf(scopes.containers, subject.kind);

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
