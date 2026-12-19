import { resolveObjectURL } from "node:buffer";

import { bytesFromBase64 } from "@repo/contract/bytes";
import type { HeldNote } from "@repo/contract/workspace/held-note";
import { paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { getEditorHostActions, getEditorHostIo, workspaceTitles } from "@repo/editor/host-io";
import type { UnsentNote } from "@repo/contract/workspace/unsent-note";
import type { OpenNote } from "@repo/editor/item/item-editor";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { deferred } from "@repo/contract/deferred";
import { nextTask } from "../../test-support/async.test-utils.ts";
import { installPageHost } from "./page-host.ts";
import type { NoteState, PageProps, Settled } from "./page-host.ts";

const NOTE = "0190a000-0000-7000-8000-0000000000a1";
const OTHER = "0190a000-0000-7000-8000-0000000000a2";

const HELD: HeldNote = {
  blocks: [{ block: paragraph("p1", "first"), section: "note" }],
  deleted: false,
  title: "Plans",
  version: 3,
};

const pageOver = () => {
  const states: NoteState[] = [];
  const answers: Settled[] = [];
  const opened: string[] = [];
  let targets = [{ id: NOTE, title: "Plans" }];
  let reads = 0;
  const keptByNative: (readonly [string, UnsentNote | null])[] = [];

  const first: PageProps = {
    createNote: async () => await Promise.resolve(OTHER),
    focus: false,
    itemId: NOTE,
    keepBlob: async () => await Promise.resolve({ sha: "kept" }),
    keepUnsent: async (itemId, note) => {
      keptByNative.push([itemId, note]);
      await Promise.resolve();
    },
    linkTargets: async () => {
      reads += 1;

      return await Promise.resolve(targets);
    },
    moved: { ids: [], seq: 0 },
    noteStanding: async () => await Promise.resolve({ deleted: false, version: 4 }),
    noteState: (state) => {
      states.push(state);
    },
    offline: false,
    openItem: (itemId) => {
      opened.push(itemId);
    },
    readFile: async () => await Promise.resolve(null),
    readItem: async () => await Promise.resolve([paragraph("p1", "first")]),
    readNote: async () => await Promise.resolve(HELD),
    saveNote: async () => await Promise.resolve({ kind: "saved", version: 4 }),
    settle: 0,
    settled: (answer) => {
      answers.push(answer);
    },
    unsent: null,
  };

  const host = installPageHost(first);

  return {
    answers,
    first,
    host,
    keptByNative,
    opened,
    reads: () => reads,
    retitle: (next: typeof targets) => {
      targets = next;
    },
    states,
  };
};

const noteThat = (start: { readonly unsaved: boolean }) => {
  let { unsaved } = start;
  const holds = deferred<boolean>();
  const listeners = new Set<() => void>();

  const note: OpenNote = {
    agentEdited: mock.fn(),
    agentEditing: mock.fn(),
    holds: async () => await holds.promise,
    itemId: NOTE,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    unloadLoses: () => false,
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
  it("reads and saves the note whole through native, and reads where it stands as native says it moved", async () => {
    const { first, host } = pageOver();
    const { notes } = getEditorHostIo();
    const save = { baseVersion: 3, blocks: HELD.blocks, id: NOTE };
    const heard = mock.fn();
    const stop = notes.follow(NOTE, heard);

    assert.deepStrictEqual(await notes.read(NOTE), HELD);
    assert.deepStrictEqual(await notes.save(save, false), { kind: "saved", version: 4 });
    host.follow({ ...first, moved: { ids: [OTHER], seq: 1 } });
    await nextTask();
    assert.strictEqual(heard.mock.callCount(), 0);
    host.follow({ ...first, moved: { ids: [NOTE], seq: 2 } });
    await nextTask();
    assert.deepStrictEqual(
      heard.mock.calls.map((call) => call.arguments),
      [[{ deleted: false, version: 4 }]],
    );
    stop();
  });

  it("reaches the workspace through the actions native handed it last", async () => {
    const { first, host, opened } = pageOver();
    const io = getEditorHostIo();
    assert.deepStrictEqual(await io.readItemBlocks(NOTE), [paragraph("p1", "first")]);

    host.follow({
      ...first,
      readItem: async () => await Promise.resolve(null),
      readNote: async () => await Promise.resolve(null),
    });

    assert.strictEqual(await io.readItemBlocks(NOTE), null);
    assert.strictEqual(await io.notes.read(NOTE), null);
    assert.strictEqual(
      await getEditorHostActions().items.createNote({ blocks: [], title: "Moved" }),
      OTHER,
    );
    io.openItem(OTHER);
    assert.deepStrictEqual(opened, [OTHER]);
  });

  it("sends a pasted file as base64, and draws a file from one native read for the page's life", async () => {
    const { first, host } = pageOver();

    const native = {
      keepBlob: async () => await Promise.resolve({ sha: "s" }),
      readFile: async () => await Promise.resolve({ base64: "AQID", mediaType: "audio/mp4" }),
    } satisfies Pick<PageProps, "keepBlob" | "readFile">;

    const keepBlob = mock.method(native, "keepBlob");
    const readFile = mock.method(native, "readFile");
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
    assert.strictEqual(readFile.mock.callCount(), 1);
    const blob = resolveObjectURL(src);
    assert.strictEqual(blob?.type, "audio/mp4");
    assert.deepStrictEqual(
      new Uint8Array((await blob?.arrayBuffer()) ?? []),
      bytesFromBase64("AQID"),
    );
    assert.strictEqual(io.readFile, null);
  });

  it("refuses a file the phone holds no copy of, and reads it again when next asked", async () => {
    const { first, host } = pageOver();

    let reads = 0;

    const readFile = async () => {
      reads += 1;

      if (reads === 1) {
        throw new Error("native answered nothing");
      }

      return await Promise.resolve(null);
    };

    host.follow({ ...first, readFile });

    await assert.rejects(getEditorHostIo().fileSrc("s"), Error);
    await assert.rejects(getEditorHostIo().fileSrc("s"), Error);
    assert.strictEqual(reads, 2);
  });

  it("keeps a note's unsent typing through native, and reads first what native handed it", () => {
    const { first, host, keptByNative } = pageOver();
    const { notes } = getEditorHostIo();
    const typed = { baseBlocks: HELD.blocks, baseVersion: 3, blocks: HELD.blocks, title: "Plans" };

    assert.strictEqual(notes.unsent.read(NOTE), null);
    host.follow({ ...first, itemId: OTHER, unsent: typed });
    assert.deepStrictEqual(notes.unsent.read(OTHER), typed);
    assert.strictEqual(notes.unsent.write(NOTE, typed), true);
    assert.deepStrictEqual(notes.unsent.read(NOTE), typed);
    notes.unsent.write(NOTE, null);
    assert.strictEqual(notes.unsent.read(NOTE), null);
    host.follow({ ...first, unsent: typed });
    assert.strictEqual(notes.unsent.read(NOTE), null);
    assert.deepStrictEqual(keptByNative, [
      [NOTE, typed],
      [NOTE, null],
    ]);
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

  it("reads the workspace's titles once it draws, and again when another item moves", async () => {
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

    retitle([{ id: OTHER, title: "Later" }]);
    host.follow({ ...first, moved: { ids: [OTHER], seq: 2 } });
    await nextTask();
    assert.strictEqual(reads(), 2);
    assert.strictEqual(workspaceTitles.getState()?.targets.length, 1);
    assert.partialDeepStrictEqual(workspaceTitles.getState()?.targets, [
      { id: OTHER, title: "Later" },
    ]);
  });

  it("reads the titles again once it missed a signal or native could not say which items moved", async () => {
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
