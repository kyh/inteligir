import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { bodyOfDoc, layBlocksOnDoc } from "@repo/editor/headless/body/body-doc";
import type { Reach } from "@repo/editor/host-io";

import { memoryNotes } from "../test-support/memory-notes.test-utils.ts";
import type { MemoryNotes } from "../test-support/memory-notes.test-utils.ts";
import { NoteDoc, SYNC_PAUSE_MS } from "./note-doc.ts";

const FILE = "0190a5d0-0000-7000-8000-000000000001";

const para = (id: string, text: string) =>
  ({ block: { children: [{ text }], id, type: "p" }, section: "note" }) satisfies BodyBlock;

const switchableReach = () => {
  let online = true;
  const listeners = new Set<() => void>();

  const reach: Reach = {
    get: () => online,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };

  return {
    reach,
    set: (next: boolean) => {
      online = next;

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

const openOver = async (notes: MemoryNotes, { reach }: { readonly reach: Reach }) => {
  const note = new NoteDoc(FILE, notes.host(reach));
  const started = note.start();
  await advanceTimers(0);
  await started;

  return note;
};

const opened = async (blocks: readonly BodyBlock[]) => {
  const notes = memoryNotes();
  notes.seed(FILE, blocks);
  const line = switchableReach();
  const note = await openOver(notes, line);

  const type = (next: readonly BodyBlock[]) => {
    layBlocksOnDoc(note.doc, next);
  };

  return { line, note, notes, shown: () => bodyOfDoc(note.doc).blocks, type };
};

beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout", "Date"] });
});

afterEach(() => {
  mock.timers.reset();
});

describe("a note's body as a device keeps and syncs it", () => {
  it("opens on what the server holds and saves typing after a pause", async () => {
    const { note, notes, shown, type } = await opened([para("a", "one")]);

    assert.deepStrictEqual(note.view(), { kind: "open", notice: null });
    assert.deepStrictEqual(shown(), [para("a", "one")]);

    type([para("a", "one, typed")]);
    assert.strictEqual(note.unsaved(), true);
    await advanceTimers(SYNC_PAUSE_MS);

    assert.deepStrictEqual(notes.blocks(FILE), [para("a", "one, typed")]);
    assert.strictEqual(note.unsaved(), false);
    note.close();
  });

  it("merges a write from elsewhere with typing in another block, refusing neither", async () => {
    const { note, notes, shown, type } = await opened([para("a", "one"), para("b", "two")]);
    type([para("a", "one"), para("b", "two, typed")]);
    notes.write(FILE, [para("a", "one, by the agent"), para("b", "two")]);
    await advanceTimers(SYNC_PAUSE_MS);

    const merged = [para("a", "one, by the agent"), para("b", "two, typed")];
    assert.deepStrictEqual(notes.blocks(FILE), merged);
    assert.deepStrictEqual(shown(), merged);
    note.close();
  });

  it("keeps typing while offline, says so, and saves it once back", async () => {
    const { line, note, notes, type } = await opened([para("a", "one")]);
    line.set(false);
    type([para("a", "offline words")]);
    await advanceTimers(SYNC_PAUSE_MS);

    assert.deepStrictEqual(note.view(), { kind: "open", notice: "offline" });
    assert.deepStrictEqual(notes.blocks(FILE), [para("a", "one")]);

    line.set(true);
    await advanceTimers(0);

    assert.deepStrictEqual(notes.blocks(FILE), [para("a", "offline words")]);
    assert.deepStrictEqual(note.view(), { kind: "open", notice: null });
    note.close();
  });

  it("still counts typing the server never took as unsaved when the note opens again offline", async () => {
    const { line, note, notes, type } = await opened([para("a", "one"), para("b", "two")]);
    line.set(false);
    type([para("a", "one")]);
    assert.strictEqual(await note.holds(), false);
    note.close();

    const again = await openOver(notes, line);
    assert.strictEqual(await again.holds(), false);
    assert.deepStrictEqual(again.view(), { kind: "open", notice: "offline" });

    line.set(true);
    await advanceTimers(0);
    assert.strictEqual(await again.holds(), true);
    assert.deepStrictEqual(notes.blocks(FILE), [para("a", "one")]);
    again.close();
  });

  it("opens a note the server has whole as saved, offline too", async () => {
    const { line, note, notes, type } = await opened([para("a", "one"), para("b", "two")]);
    type([para("a", "one, typed")]);
    await advanceTimers(SYNC_PAUSE_MS);
    notes.write(FILE, [para("a", "one, by the agent")]);
    await advanceTimers(0);
    note.close();
    line.set(false);

    const again = await openOver(notes, line);
    assert.strictEqual(await again.holds(), true);
    assert.deepStrictEqual(again.view(), { kind: "open", notice: null });
    again.close();
  });

  it("counts typing as unsaved when another open copy of the note saved without it", async () => {
    const { line, note, notes, type } = await opened([para("a", "one"), para("b", "two")]);
    const other = await openOver(notes, line);
    line.set(false);
    type([para("a", "one, typed"), para("b", "two")]);
    note.close();
    line.set(true);
    layBlocksOnDoc(other.doc, [para("a", "one"), para("b", "two, typed")]);
    await advanceTimers(SYNC_PAUSE_MS);
    assert.strictEqual(await other.holds(), true);
    other.close();
    line.set(false);

    const again = await openOver(notes, line);
    assert.strictEqual(await again.holds(), false);
    assert.deepStrictEqual([...notes.unsynced], [FILE]);
    again.close();
  });

  it("asks nothing about typing in a note that is gone for good", async () => {
    const { line, note, notes, type } = await opened([para("a", "one")]);
    line.set(false);
    type([para("a", "one, typed")]);
    note.close();
    line.set(true);
    notes.purge(FILE);

    const again = await openOver(notes, line);
    assert.deepStrictEqual(again.view(), { kind: "missing" });
    assert.strictEqual(await again.holds(), true);
    again.close();
  });

  it("tells the device when a note holds typing the server lacks, and when it no longer does", async () => {
    const { line, note, notes, type } = await opened([para("a", "one")]);
    assert.deepStrictEqual([...notes.unsynced], []);

    line.set(false);
    type([para("a", "offline words")]);
    await advanceTimers(SYNC_PAUSE_MS);
    note.close();
    assert.deepStrictEqual([...notes.unsynced], [FILE]);

    line.set(true);
    const again = new NoteDoc(FILE, notes.host(line.reach));
    const started = again.start();
    await advanceTimers(0);
    await started;
    assert.deepStrictEqual([...notes.unsynced], []);
    again.close();
  });

  it("says everything is saved the moment the server has it", async () => {
    const { note, type } = await opened([para("a", "one")]);
    const heard: boolean[] = [];
    note.subscribe(() => {
      heard.push(note.unsaved());
    });
    type([para("a", "one, typed")]);
    await advanceTimers(SYNC_PAUSE_MS);

    assert.strictEqual(heard.at(-1), false);
    note.close();
  });

  it("still counts typing as unsaved while its file is in Deleted", async () => {
    const { note, notes, type } = await opened([para("a", "one")]);
    notes.remove(FILE);
    type([para("a", "one, typed")]);
    await advanceTimers(SYNC_PAUSE_MS);

    assert.deepStrictEqual([...notes.unsynced], [FILE]);
    note.close();
  });

  it("stops taking edits once the file is in Deleted", async () => {
    const { note, notes } = await opened([para("a", "one")]);
    notes.remove(FILE);
    await advanceTimers(0);

    assert.deepStrictEqual(note.view(), { kind: "open", notice: "deleted" });
    note.close();
  });

  it("opens again after a close, as React's development mode does to every editor", async () => {
    const notes = memoryNotes();
    notes.seed(FILE, [para("a", "one")]);
    const note = new NoteDoc(FILE, notes.host(switchableReach().reach));
    const first = note.start();
    note.close();
    const second = note.start();
    await advanceTimers(0);
    await Promise.all([first, second]);

    assert.deepStrictEqual(note.view(), { kind: "open", notice: null });
    note.close();
  });

  it("opens a note made on this device before the workspace has it, and saves it once it lands", async () => {
    const notes = memoryNotes();
    let making = true;

    const note = new NoteDoc(
      FILE,
      notes.host(switchableReach().reach, () => making),
    );

    await note.start();

    assert.deepStrictEqual(note.view(), { kind: "open", notice: null });
    layBlocksOnDoc(note.doc, [para("a", "typed before it landed")]);

    notes.seed(FILE, []);
    making = false;
    await advanceTimers(SYNC_PAUSE_MS);

    assert.deepStrictEqual(notes.blocks(FILE), [para("a", "typed before it landed")]);
    note.close();
  });

  it("says a file the server never had is missing", async () => {
    const notes = memoryNotes();
    const note = new NoteDoc(FILE, notes.host(switchableReach().reach));
    await note.start();

    assert.deepStrictEqual(note.view(), { kind: "missing" });
    note.close();
  });
});
