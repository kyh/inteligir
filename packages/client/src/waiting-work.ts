import type { QueryClient } from "@tanstack/query-core";

import { shownTitle } from "@repo/contract/files/file-name";

import type { V1Queries } from "./workspace-cache.ts";

/** What this device holds that the workspace doesn't have yet, all of it lost by signing out. */
export interface WaitingWork {
  /** The titles of notes whose typing hasn't saved. */
  readonly notes: readonly string[];
  /** Renames, moves and other writes waiting for a connection. */
  readonly changes: number;
  /** Shares waiting in the outbox. */
  readonly saves: number;
}

export const SIGN_OUT_ASKS = "Sign out before it saves?";

const NOTES_NAMED_MAX = 2;

const titleOf = (queryClient: QueryClient, { workspace }: V1Queries, id: string) => {
  const input = { input: { id } };

  const held =
    queryClient.getQueryData(workspace.files.row.queryKey(input)) ??
    queryClient.getQueryData(workspace.files.get.queryKey(input));

  return shownTitle(held?.card.title ?? "");
};

export const waitingWork = (
  queryClient: QueryClient,
  queries: V1Queries,
  { noteIds, saves }: { readonly noteIds: readonly string[]; readonly saves: number },
) =>
  ({
    changes: queryClient.isMutating({ predicate: (mutation) => mutation.state.isPaused }),
    notes: noteIds.map((id) => titleOf(queryClient, queries, id)),
    saves,
  }) satisfies WaitingWork;

export const isWorkWaiting = ({ changes, notes, saves }: WaitingWork) =>
  changes > 0 || notes.length > 0 || saves > 0;

const counted = (count: number, one: string) =>
  count === 0 ? [] : [count === 1 ? `1 ${one}` : `${String(count)} ${one}s`];

const listed = (parts: readonly string[]) =>
  parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1) ?? ""}`;

/** Says what signing out would lose, and how to keep it. */
export const waitingWorkText = ({ changes, notes, saves }: WaitingWork) => {
  const named =
    notes.length > NOTES_NAMED_MAX
      ? `${String(notes.length)} notes`
      : listed(notes.map((title) => `“${title}”`));

  const typing = notes.length === 0 ? [] : [`typing in ${named}`];
  const parts = [...typing, ...counted(changes, "change"), ...counted(saves, "save")];
  const one = parts.length === 1 && changes + saves <= 1;
  const what = listed(parts);

  return [
    `${what.charAt(0).toUpperCase()}${what.slice(1)} ${one ? "hasn't" : "haven't"} reached your workspace yet. Signing out discards ${one ? "it" : "them"}.`,
    ...(notes.length === 0
      ? []
      : [
          `To keep the typing, open ${notes.length === 1 ? "the" : "each"} note while you're online and let it save.`,
        ]),
  ].join(" ");
};
