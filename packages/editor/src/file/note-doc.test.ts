import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { bodyOfDoc, layBlocksOnDoc } from "@repo/editor/headless/body/body-doc";
import type { Reach } from "@repo/editor/host-io";

import { memoryNotes } from "../test-support/memory-notes.test-utils.ts";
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

const opened = async (blocks: readonly BodyBlock[]) => {
  const notes = memoryNotes();
  notes.seed(FILE, blocks);
  const line = switchableReach();
  const note = new NoteDoc(FILE, notes.host(line.reach));
  const started = note.start();
  await advanceTimers(0);
  await started;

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
