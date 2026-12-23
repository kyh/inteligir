import { resolveObjectURL } from "node:buffer";

import { bytesFromBase64 } from "@repo/contract/bytes";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { getEditorHostActions, getEditorHostIo, workspaceTitles } from "@repo/editor/host-io";
import type { OpenNote } from "@repo/editor/file/file-editor";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { deferred } from "@repo/contract/deferred";
import { nextTask } from "../../test-support/async.test-utils.ts";
import { installPageHost } from "./page-host.ts";
import type { NoteState, PageProps, Settled } from "./page-host.ts";

const NOTE = "0190a000-0000-7000-8000-0000000000a1";
const OTHER = "0190a000-0000-7000-8000-0000000000a2";

const pageOver = () => {
  const states: NoteState[] = [];
  const answers: Settled[] = [];
  const unsynced: boolean[] = [];
  const opened: string[] = [];
  let targets = [{ id: NOTE, parentId: null, title: "Plans" }];
  let reads = 0;

  const first: PageProps = {
    createNote: async () => await Promise.resolve(OTHER),
    focus: false,
    fileId: NOTE,
    keepBlob: async () => await Promise.resolve({ sha: "kept" }),
    linkTargets: async () => {
      reads += 1;

      return await Promise.resolve({ folders: [], targets });
    },
    moved: { ids: [], seq: 0 },
    noteState: (state) => {
      states.push(state);
    },
    making: false,
    offline: false,
    openFile: (fileId) => {
      opened.push(fileId);
    },
    readBlob: async () => await Promise.resolve(null),
    readFile: async () => await Promise.resolve([paragraph("p1", "first")]),
    syncNote: async () => await Promise.resolve({ kind: "synced", update: "AAA=", vector: "AA==" }),
    settle: 0,
    unsynced: (holds) => {
      unsynced.push(holds);
    },
    settled: (answer) => {
      answers.push(answer);
    },
  };

  const host = installPageHost(first);

  return {
    answers,
    first,
    host,
    opened,
    reads: () => reads,
    retitle: (next: typeof targets) => {
      targets = next;
    },
    states,
    unsynced,
  };
};

const noteThat = (start: { readonly unsaved: boolean }) => {
  let { unsaved } = start;
  const holds = deferred<boolean>();
  const listeners = new Set<() => void>();

  const note: OpenNote = {
    holds: async () => await holds.promise,
    fileId: NOTE,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    unsaved: () => unsaved,
  };

  return {
    answer: holds.resolve,
    listeners,
    note,
    turn: (next: boolean) => {
      unsaved = next;

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

describe("the note page's host", () => {
  it("syncs the note's body through native in base64, and tells the note when native says it moved", async () => {
    const { first, host } = pageOver();
    const { notes } = getEditorHostIo();
    const heard = mock.fn();
    const stop = notes.follow(NOTE, heard);

    assert.deepStrictEqual(await notes.sync(NOTE, Uint8Array.of(0, 0), Uint8Array.of(0)), {
      kind: "synced",
      update: Uint8Array.of(0, 0),
      vector: Uint8Array.of(0),
    });
    host.follow({ ...first, moved: { ids: [OTHER], seq: 1 } });
    await nextTask();
    assert.strictEqual(heard.mock.callCount(), 0);
    host.follow({ ...first, moved: { ids: [NOTE], seq: 2 } });
    await nextTask();
    assert.strictEqual(heard.mock.callCount(), 1);
    stop();
  });

  it("tells native when the note holds typing the workspace lacks, and when it no longer does", () => {
    const { unsynced } = pageOver();
    const { notes } = getEditorHostIo();
    const mark = notes.unsynced(NOTE);
    mark.typed();
    mark.typed();
    mark.saved();
    assert.deepStrictEqual(unsynced, [true, false]);
  });

  it("reaches the workspace through the actions native handed it last", async () => {
    const { first, host, opened } = pageOver();
    const io = getEditorHostIo();
    assert.deepStrictEqual(await io.readFileBlocks(NOTE), [paragraph("p1", "first")]);

    host.follow({
      ...first,
      readFile: async () => await Promise.resolve(null),
      syncNote: async () => await Promise.resolve({ kind: "missing" }),
    });

    assert.strictEqual(await io.readFileBlocks(NOTE), null);
    assert.deepStrictEqual(await io.notes.sync(NOTE, Uint8Array.of(0, 0), Uint8Array.of(0)), {
      kind: "missing",
    });
    assert.strictEqual(
      await getEditorHostActions().files.createNote({ blocks: [], title: "Moved" }),
      OTHER,
    );
    io.openFile(OTHER);
    assert.deepStrictEqual(opened, [OTHER]);
  });

  it("sends a pasted file as base64, and draws a file from one native read for the page's life", async () => {
    const { first, host } = pageOver();

    const native = {
      keepBlob: async () => await Promise.resolve({ sha: "s" }),
      readBlob: async () => await Promise.resolve({ base64: "AQID", mediaType: "audio/mp4" }),
    } satisfies Pick<PageProps, "keepBlob" | "readBlob">;

    const keepBlob = mock.method(native, "keepBlob");
    const readBlob = mock.method(native, "readBlob");
    host.follow({ ...first, ...native });
    const io = getEditorHostIo();

    assert.deepStrictEqual(await io.keepBlob(Uint8Array.from([1, 2, 3]), "image/png"), {
      sha: "s",
    });
    assert.ok(
      keepBlob.mock.calls.some((call) =>
        isDeepStrictEqual(call.arguments, [{ base64: "AQID", mediaType: "image/png" }]),
      ),
    );
    const [src, again] = await Promise.all([io.fileSrc("s"), io.fileSrc("s")]);
    assert.strictEqual(again, src);
    assert.strictEqual(await io.fileSrc("s"), src);
    assert.strictEqual(readBlob.mock.callCount(), 1);
    const blob = resolveObjectURL(src);
    assert.strictEqual(blob?.type, "audio/mp4");
    assert.deepStrictEqual(
      new Uint8Array((await blob?.arrayBuffer()) ?? []),
      bytesFromBase64("AQID"),
    );
    assert.strictEqual(io.readBlob, null);
  });

  it("refuses a file the phone holds no copy of, and reads it again when next asked", async () => {
    const { first, host } = pageOver();

    let reads = 0;

    const readBlob = async () => {
      reads += 1;

      if (reads === 1) {
        throw new Error("native answered nothing");
      }

      return await Promise.resolve(null);
    };

    host.follow({ ...first, readBlob });

    await assert.rejects(getEditorHostIo().fileSrc("s"), Error);
    await assert.rejects(getEditorHostIo().fileSrc("s"), Error);
    assert.strictEqual(reads, 2);
  });

  it("tells the note the moment native says there is no connection", () => {
    const { first, host } = pageOver();
    const { notes } = getEditorHostIo();
    const heard = mock.fn();
    notes.reach.subscribe(heard);

    host.follow({ ...first, offline: false });
    assert.strictEqual(heard.mock.callCount(), 0);
    host.follow({ ...first, offline: true });

    assert.strictEqual(notes.reach.get(), false);
    assert.strictEqual(heard.mock.callCount(), 1);
  });

  it("reads the workspace's titles once it draws, and again when another file moves", async () => {
    const { first, host, reads, retitle } = pageOver();
    host.follow(first);
    await nextTask();
    assert.strictEqual(workspaceTitles.getState()?.targets.length, 1);
    assert.partialDeepStrictEqual(workspaceTitles.getState()?.targets, [
      { id: NOTE, title: "Plans" },
    ]);

    host.follow({ ...first, moved: { ids: [NOTE], seq: 1 } });
    await nextTask();
    assert.strictEqual(reads(), 1);

    retitle([{ id: OTHER, parentId: null, title: "Later" }]);
    host.follow({ ...first, moved: { ids: [OTHER], seq: 2 } });
    await nextTask();
    assert.strictEqual(reads(), 2);
    assert.strictEqual(workspaceTitles.getState()?.targets.length, 1);
    assert.partialDeepStrictEqual(workspaceTitles.getState()?.targets, [
      { id: OTHER, title: "Later" },
    ]);
  });

  it("reads the titles again once it missed a signal or native could not say which files moved", async () => {
    const { first, host, reads } = pageOver();
    host.follow(first);
    await nextTask();

    host.follow({ ...first, moved: { ids: [NOTE], seq: 2 } });
    await nextTask();
    assert.strictEqual(reads(), 2);

    host.follow({ ...first, moved: { ids: [NOTE], seq: 2 } });
    host.follow({ ...first, moved: { ids: null, seq: 3 } });
    await nextTask();
    assert.strictEqual(reads(), 3);
  });

  it("tells native its note is being edited only while an edit may not be held, once each time that turns", () => {
    const { host, states } = pageOver();
    const open = noteThat({ unsaved: false });

    host.noteIs(null);
    host.noteIs(open.note);
    open.turn(false);
    open.turn(true);
    open.turn(true);
    open.turn(false);
    host.noteIs(null);

    assert.deepStrictEqual(states, ["none", "reading", "editing", "reading", "none"]);
    assert.strictEqual(open.listeners.size, 0);
  });

  it("answers a leave's ask once the open note holds every edit made here", async () => {
    const { answers, first, host } = pageOver();
    host.follow({ ...first, settle: 1 });
    await nextTask();
    assert.deepStrictEqual(answers, [{ ask: 1, holds: true }]);

    const open = noteThat({ unsaved: true });
    host.noteIs(open.note);
    host.follow({ ...first, settle: 2 });
    await nextTask();
    assert.strictEqual(answers.length, 1);
    open.answer(false);
    await nextTask();

    assert.deepStrictEqual(answers, [
      { ask: 1, holds: true },
      { ask: 2, holds: false },
    ]);
  });
});
