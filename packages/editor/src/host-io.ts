import { titleKey } from "@repo/contract/workspace/derive-file";
import type { NoteSynced } from "@repo/contract/workspace/held-note";
import type { Doc } from "yjs";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";

import { foldTitle } from "@repo/editor/rank-titles";
import type { FoldedTitle } from "@repo/editor/rank-titles";

export interface LinkTarget {
  readonly id: string;
  readonly title: string;
}

/** A file or folder and the folder it sits in, for a breadcrumb. */
export interface Place extends LinkTarget {
  readonly parentId: string | null;
}

export interface WorkspaceTitles {
  readonly targets: readonly (LinkTarget & FoldedTitle)[];
  readonly byId: ReadonlyMap<string, string>;
  readonly byKey: ReadonlyMap<string, LinkTarget | null>;
  readonly places: ReadonlyMap<string, Place>;
  readonly folders: readonly Place[];
}

const titles = createStore<WorkspaceTitles | null>()(() => null);

export const workspaceTitles: Pick<
  StoreApi<WorkspaceTitles | null>,
  "getState" | "getInitialState" | "subscribe"
> = titles;

export const setWorkspaceTitles = (
  targets: readonly (LinkTarget & { readonly parentId?: string | null })[],
  folders: readonly Place[] = [],
) => {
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
      folders,
      places: new Map(
        [...targets, ...folders].map(({ id, parentId, title }) => [
          id,
          { id, parentId: parentId ?? null, title },
        ]),
      ),
      targets: targets.map((target) => ({ ...target, folded: foldTitle(target.title) })),
    },
    true,
  );
};

/** A saved view a note can show, as its picker lists it. */
export interface ViewChoice {
  readonly id: string;
  readonly name: string;
  /** Where it looks: its folder's name, or that it's a smart folder. */
  readonly place: string;
}

export interface ViewEmbeds {
  /** The views a note can link, for its picker. The view itself draws by `ViewEmbedProvider`. */
  readonly choices: () => Promise<readonly ViewChoice[]>;
}

export interface EditorHostIo {
  /** Null where this app draws no views inside a note. */
  readonly views: ViewEmbeds | null;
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

/** A note's document kept on the device. */
export interface KeptDoc {
  /** Lands once the document holds the device's copy, with what `keepSaved` was last given. */
  readonly loaded: Promise<Uint8Array | null>;
  /** Keeps a snapshot of the document the server has whole, beside the copy. */
  readonly keepSaved: (snapshot: Uint8Array) => void;
  readonly stop: () => void;
}

/**
 * How a device remembers that a note holds typing the workspace doesn't have, so it can say what
 * a sign-out would lose after the note has closed.
 */
export interface UnsyncedMark {
  /** Called on every edit. */
  readonly typed: () => void;
  /** Called once the workspace has everything this visit's document holds. */
  readonly saved: () => void;
}

export interface NoteHost {
  readonly sync: (fileId: string, update: Uint8Array, vector: Uint8Array) => Promise<NoteSynced>;
  /** Calls back whenever the file may have moved on the server. */
  readonly follow: (fileId: string, listener: () => void) => () => void;
  readonly keep: (fileId: string, doc: Doc) => KeptDoc;
  /** Whether this device made the note and the workspace doesn't have it yet. */
  readonly making: (fileId: string) => boolean;
  /** Asked before the note's kept copy loads, for the mark this visit to the note reports to. */
  readonly unsynced: (fileId: string) => UnsyncedMark;
  readonly reach: Reach;
}

interface AgentRequestActions {
  askAboutSelection: (selectionText: string) => void;
}

interface NewNote {
  readonly title: string;
  readonly blocks: readonly WorkspaceBlock[];
  /** The folder to make it in; left out, it goes beside the open file. */
  readonly parentId?: string | null;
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
