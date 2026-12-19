import { oneAtATime } from "@repo/client/one-at-a-time";
import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { installEditorHost, setWorkspaceTitles } from "@repo/editor/host-io";
import type { UnsentNote } from "@repo/contract/workspace/unsent-note";
import type { NoteStanding } from "@repo/editor/host-io";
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
}

export interface MovedFiles {
  readonly seq: number;
  readonly ids: readonly string[] | null;
}

export interface PageProps extends WorkspaceActions, NoteReports {
  readonly fileId: string;
  readonly unsent: UnsentNote | null;
  readonly offline: boolean;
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

export const installPageHost = (first: PageProps) => {
  let props = first;
  let followed = false;
  let note: OpenNote | null = null;
  let stopNote = nothingToDo;
  let reported: NoteState | null = null;
  const reachListeners = new Set<() => void>();
  const followers = new Set<(standing: NoteStanding) => void>();

  const fileSrcs = new Map<string, Promise<string>>();

  const kept = new Map<string, UnsentNote>();
  const seeded = new Set<string>();

  const seed = (next: PageProps) => {
    if (seeded.has(next.fileId)) {
      return;
    }

    seeded.add(next.fileId);

    if (next.unsent !== null) {
      kept.set(next.fileId, next.unsent);
    }
  };

  seed(first);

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
    setWorkspaceTitles(await props.linkTargets());
  });

  const readStanding = oneReadAtATime(async () => {
    const standing = await props.noteStanding(props.fileId);

    if (standing !== null) {
      for (const follower of followers) {
        follower(standing);
      }
    }
  });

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
          await props.createNote({ blocks: [...made.blocks], title: made.title }),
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
        read: async (fileId) => await props.readNote(fileId),
        save: async (save) => await props.saveNote(save),
        unsent: {
          read: (fileId) => kept.get(fileId) ?? null,
          write: (fileId, typed) => {
            if (typed === null) {
              kept.delete(fileId);
            } else {
              kept.set(fileId, typed);
            }

            void props.keepUnsent(fileId, typed).catch(nothingToDo);

            return true;
          },
        },
      },
      openFile: (fileId) => {
        props.openFile(fileId);
      },
      readBlob: null,
      readFileBlocks: async (fileId) => await props.readFile(fileId),
    },
  });

  return {
    follow: (next) => {
      const before = props;
      props = next;

      seed(next);

      if (!followed) {
        followed = true;
        void readTargets();
      }

      if (next.offline !== before.offline) {
        for (const listener of reachListeners) {
          listener();
        }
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
          void readStanding();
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
