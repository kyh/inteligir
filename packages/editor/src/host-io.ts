import { titleKey } from "@repo/contract/workspace/derive-file";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/workspace/held-note";
import type { UnsentNote } from "@repo/contract/workspace/unsent-note";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";

import { foldTitle } from "@repo/editor/rank-titles";
import type { FoldedTitle } from "@repo/editor/rank-titles";

export interface LinkTarget {
  readonly id: string;
  readonly title: string;
}

export interface WorkspaceTitles {
  readonly targets: readonly (LinkTarget & FoldedTitle)[];
  readonly byId: ReadonlyMap<string, string>;
  readonly byKey: ReadonlyMap<string, LinkTarget | null>;
}

const titles = createStore<WorkspaceTitles | null>()(() => null);

export const workspaceTitles: Pick<
  StoreApi<WorkspaceTitles | null>,
  "getState" | "getInitialState" | "subscribe"
> = titles;

export const setWorkspaceTitles = (targets: readonly LinkTarget[]) => {
  const byKey = new Map<string, LinkTarget | null>();

  for (const target of targets) {
    const key = titleKey(target.title);

    if (key !== "") {
      byKey.set(key, byKey.has(key) ? null : target);
    }
  }

  titles.setState(
    {
      byId: new Map(targets.map((target) => [target.id, target.title])),
      byKey,
      targets: targets.map((target) => ({ ...target, folded: foldTitle(target.title) })),
    },
    true,
  );
};

export interface EditorHostIo {
  readonly openFile: (fileId: string) => void;
  readonly readFileBlocks: (fileId: string) => Promise<readonly WorkspaceBlock[] | null>;
  readonly fileSrc: (sha: string) => Promise<string>;
  readonly readBlob: ((sha: string) => Promise<Blob>) | null;
  readonly keepBlob: (
    bytes: Uint8Array<ArrayBuffer>,
    mime: string,
  ) => Promise<{ readonly sha: string }>;
  readonly fileMaxBytes: number;
  readonly notes: NoteHost;
}

export interface Reach {
  readonly get: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
}

export interface NoteStanding {
  readonly version: number;
  readonly deleted: boolean;
}

export type { UnsentNote } from "@repo/contract/workspace/unsent-note";

export interface UnsentNotes {
  readonly read: (fileId: string) => UnsentNote | null;
  readonly write: (fileId: string, note: UnsentNote | null) => boolean;
}

export interface NoteHost {
  readonly read: (fileId: string) => Promise<HeldNote | null>;
  readonly save: (save: NoteSave, outlives: boolean) => Promise<NoteSaved>;
  readonly follow: (fileId: string, listener: (standing: NoteStanding) => void) => () => void;
  readonly reach: Reach;
  readonly unsent: UnsentNotes;
}

interface AgentRequestActions {
  askAboutSelection: (selectionText: string) => void;
}

interface NewNote {
  readonly title: string;
  readonly blocks: readonly WorkspaceBlock[];
}

export interface FileActions {
  readonly createNote: (note: NewNote) => Promise<string>;
}

export interface EditorHostActions {
  readonly agent: AgentRequestActions;
  readonly files: FileActions;
}

export interface EditorHost {
  readonly io: EditorHostIo;
  readonly actions: EditorHostActions;
}

let installed: EditorHost | null = null;

export const installEditorHost = (host: EditorHost) => {
  installed = host;
};

const installedHost = () => {
  if (installed === null) {
    throw new Error("no editor host installed — the app must installEditorHost() before mounting");
  }

  return installed;
};

export const getEditorHostIo = () => installedHost().io;

export const getEditorHostActions = () => installedHost().actions;
