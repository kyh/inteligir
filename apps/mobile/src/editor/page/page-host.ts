import { oneAtATime } from "@repo/client/one-at-a-time";
import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import type { NoteSynced } from "@repo/contract/workspace/held-note";
import { keptOnDevice } from "@repo/editor/file/kept-docs";
import { installEditorHost, setWorkspaceTitles } from "@repo/editor/host-io";
import type { ViewEmbeds } from "@repo/editor/host-io";
import type { OpenNote } from "@repo/editor/file/file-editor";
import type { WorkspaceActions } from "./workspace-actions.ts";

export type NoteState = "none" | "reading" | "editing";

export interface Settled {
  readonly ask: number;
  readonly holds: boolean;
}

interface NoteReports {
  readonly noteState: (state: NoteState) => void;
  readonly settled: (answer: Settled) => void;
  /** Told when this note starts or stops holding typing the workspace doesn't have. */
  readonly unsynced: (holds: boolean) => void;
}

export interface MovedFiles {
  readonly seq: number;
  readonly ids: readonly string[] | null;
}

export interface PageProps extends WorkspaceActions, NoteReports {
  readonly fileId: string;
  readonly offline: boolean;
  /** This iPhone made the note and the workspace doesn't have it yet. */
  readonly making: boolean;
  readonly moved: MovedFiles;
  readonly settle: number;
  readonly focus: boolean;
}

interface PageHost {
  readonly follow: (props: PageProps) => void;
  readonly noteIs: (note: OpenNote | null) => void;
}

const stateOf = (note: OpenNote | null) => {
  if (note === null) {
    return "none" as const;
  }

  return (note.unsaved() ? "editing" : "reading") satisfies NoteState;
};

const oneReadAtATime = (read: () => Promise<void>) =>
  oneAtATime(async () => {
    await Promise.allSettled([read()]);
  });

// oxlint-disable-next-line no-empty-function -- the touch profile draws no Ask agent
const nothingToDo = () => {};

export const installPageHost = (first: PageProps, views: ViewEmbeds | null = null) => {
  let props = first;
  let followed = false;
  let note: OpenNote | null = null;
  let stopNote = nothingToDo;
  let reported: NoteState | null = null;
  const reachListeners = new Set<() => void>();
  const followers = new Set<() => void>();

  const fileSrcs = new Map<string, Promise<string>>();

  const srcOf = async (sha: string) => {
    const [made] = await Promise.allSettled([
      (async () => {
        const file = await props.readBlob(sha);

        return file === null
          ? null
          : URL.createObjectURL(new Blob([bytesFromBase64(file.base64)], { type: file.mediaType }));
      })(),
    ]);

    if (made.status === "fulfilled" && made.value !== null) {
      return made.value;
    }

    fileSrcs.delete(sha);
    throw new Error("the phone holds no copy of this file now");
  };

  const readTargets = oneReadAtATime(async () => {
    const { folders, targets } = await props.linkTargets();
    setWorkspaceTitles(targets, folders);
  });

  const tellFollowers = () => {
    for (const follower of followers) {
      follower();
    }
  };

  const sync = async (fileId: string, update: Uint8Array, vector: Uint8Array) => {
    const synced = await props.syncNote(fileId, base64FromBytes(update), base64FromBytes(vector));

    return (
      "update" in synced
        ? {
            kind: synced.kind,
            update: bytesFromBase64(synced.update),
            vector: bytesFromBase64(synced.vector),
          }
        : { kind: synced.kind }
    ) satisfies NoteSynced;
  };

  const report = () => {
    const state = stateOf(note);

    if (state !== reported) {
      reported = state;
      props.noteState(state);
    }
  };

  const answer = async (ask: number) => {
    const holds = note === null || (await note.holds());
    props.settled({ ask, holds });
  };

  installEditorHost({
    actions: {
      agent: { askAboutSelection: nothingToDo },
      files: {
        createNote: async (made) =>
          await props.createNote({
            blocks: [...made.blocks],
            parentId: made.parentId,
            title: made.title,
          }),
      },
    },
    io: {
      fileMaxBytes: BLOB_MAX_BYTES,
      fileSrc: async (sha) => {
        const src = fileSrcs.get(sha) ?? srcOf(sha);
        fileSrcs.set(sha, src);

        return await src;
      },
      keepBlob: async (bytes, mime) =>
        await props.keepBlob({ base64: base64FromBytes(bytes), mediaType: mime }),
      notes: {
        keep: keptOnDevice,
        making: () => props.making,
        follow: (_fileId, listener) => {
          followers.add(listener);

          return () => {
            followers.delete(listener);
          };
        },
        reach: {
          get: () => !props.offline,
          subscribe: (listener) => {
            reachListeners.add(listener);

            return () => {
              reachListeners.delete(listener);
            };
          },
        },
        sync,
        unsynced: () => {
          // Null until the first word, since an earlier visit may have left typing here.
          let told: boolean | null = null;

          // Each word crosses to the app, so it goes only when it changes.
          const tell = (holds: boolean) => {
            if (told !== holds) {
              told = holds;
              props.unsynced(holds);
            }
          };

          return {
            saved: () => {
              tell(false);
            },
            typed: () => {
              tell(true);
            },
          };
        },
      },
      openFile: (fileId) => {
        props.openFile(fileId);
      },
      readBlob: null,
      readFileBlocks: async (fileId) => await props.readFile(fileId),
      views,
    },
  });

  return {
    follow: (next) => {
      const before = props;
      props = next;

      if (!followed) {
        followed = true;
        void readTargets();
      }

      if (next.offline !== before.offline) {
        for (const listener of reachListeners) {
          listener();
        }
      }

      // The note landed: ask for it now rather than at the next retry.
      if (before.making && !next.making) {
        tellFollowers();
      }

      if (next.moved.seq !== before.moved.seq) {
        const ids =
          next.moved.seq === before.moved.seq + 1 && next.moved.ids !== null
            ? new Set(next.moved.ids)
            : null;

        if (ids === null || [...ids].some((id) => id !== next.fileId)) {
          void readTargets();
        }

        if (ids === null || ids.has(next.fileId)) {
          tellFollowers();
        }
      }

      if (next.settle !== before.settle) {
        void answer(next.settle);
      }
    },
    noteIs: (next) => {
      stopNote();
      note = next;
      stopNote = next?.subscribe(report) ?? nothingToDo;
      report();
    },
  } satisfies PageHost;
};
