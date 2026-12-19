import { fileSha } from "@repo/contract/workspace/file-sha";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";

import { installEditorHost, setWorkspaceTitles } from "@repo/editor/host-io";
import type { EditorHostIo, FileActions, LinkTarget, Reach } from "@repo/editor/host-io";

import { memoryNotes } from "./memory-notes.test-utils.ts";
import type { MemoryNotes } from "./memory-notes.test-utils.ts";

type HostCall =
  | { readonly action: "openFile"; readonly args: readonly [string] }
  | { readonly action: "createNote"; readonly args: readonly unknown[] }
  | { readonly action: "keepBlob"; readonly args: readonly [Uint8Array, string] };

export interface FakeEditorHostOptions {
  readonly titles?: readonly LinkTarget[];
  readonly fileBlocks?: (fileId: string) => readonly WorkspaceBlock[] | null;
  readonly blobs?: ReadonlyMap<string, Blob>;
  readonly keepBlob?: EditorHostIo["keepBlob"];
  readonly fileMaxBytes?: number;
  readonly savesFiles?: boolean;
  readonly createNote?: FileActions["createNote"];
  readonly offline?: boolean;
  readonly notes?: MemoryNotes;
}

const ignore = () => {};

const FILE_MAX_BYTES = 100 * 1024 * 1024;

const FILES_ORIGIN = "https://files.test";

export const installFakeEditorHost = (options: FakeEditorHostOptions = {}) => {
  const calls: HostCall[] = [];
  const blobs = new Map(options.blobs);
  const reachListeners = new Set<() => void>();
  let offline = options.offline ?? false;
  let made = 0;
  const notes = options.notes ?? memoryNotes();

  const reach: Reach = {
    get: () => !offline,
    subscribe: (listener) => {
      reachListeners.add(listener);

      return () => {
        reachListeners.delete(listener);
      };
    },
  };

  const files: FileActions = {
    createNote: async (note) => {
      calls.push({ action: "createNote", args: [note] });

      if (options.createNote !== undefined) {
        return await options.createNote(note);
      }

      made += 1;

      return await Promise.resolve(`note-${String(made)}`);
    },
  };

  setWorkspaceTitles(options.titles ?? []);

  const io: EditorHostIo = {
    fileMaxBytes: options.fileMaxBytes ?? FILE_MAX_BYTES,
    views: null,
    keepBlob: async (bytes, mime) => {
      calls.push({ action: "keepBlob", args: [bytes, mime] });

      if (options.keepBlob !== undefined) {
        return await options.keepBlob(bytes, mime);
      }

      if (mime === "") {
        return await Promise.reject(new Error("a file is kept under a type"));
      }

      const sha = fileSha(bytes);
      blobs.set(sha, new Blob([bytes], { type: mime }));

      return await Promise.resolve({ sha });
    },
    openFile: (fileId) => {
      calls.push({ action: "openFile", args: [fileId] });
    },
    fileSrc: async (sha) =>
      await (blobs.has(sha)
        ? Promise.resolve(`${FILES_ORIGIN}/${sha}`)
        : Promise.reject(new Error(`no file ${sha}`))),
    readBlob:
      options.savesFiles === false
        ? null
        : async (sha) => {
            const file = blobs.get(sha);

            return await (file === undefined
              ? Promise.reject(new Error(`no file ${sha}`))
              : Promise.resolve(file));
          },
    notes: notes.host(reach),
    readFileBlocks: async (fileId) => await Promise.resolve(options.fileBlocks?.(fileId) ?? null),
  };

  installEditorHost({
    actions: {
      agent: { askAboutSelection: ignore },
      files,
    },
    io,
  });

  return {
    calls,
    blobs,
    notes,
    goOffline: (next: boolean) => {
      offline = next;

      for (const listener of reachListeners) {
        listener();
      }
    },
  };
};
