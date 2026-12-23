import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { z } from "zod";

import { forgetUnsyncedNotes, markUnsyncedNote, unsyncedNotes } from "./unsynced-notes.ts";

const NOTE = "0190a000-0000-7000-8000-000000000001";
const OTHER = "0190a000-0000-7000-8000-000000000002";

const heldSchema = z.record(z.string(), z.string());

let full = false;

class MemoryStorage {
  getItem(key: string) {
    return heldSchema.parse(Object.fromEntries(Object.entries(this)))[key] ?? null;
  }

  setItem(key: string, value: string) {
    if (full) {
      throw new DOMException("no room", "QuotaExceededError");
    }

    Reflect.set(this, key, value);
  }

  removeItem(key: string) {
    Reflect.deleteProperty(this, key);
  }
}

beforeEach(() => {
  full = false;
  Object.assign(globalThis, { window: { localStorage: new MemoryStorage() } });
  forgetUnsyncedNotes();
});

describe("notes with typing only this browser has", () => {
  it("are listed from the first edit until everything typed is saved", () => {
    const mark = markUnsyncedNote(NOTE);
    assert.deepStrictEqual(unsyncedNotes(), []);

    mark.typed();
    mark.typed();
    markUnsyncedNote(OTHER).typed();
    assert.deepStrictEqual(unsyncedNotes(), [NOTE, OTHER]);

    mark.saved();
    assert.deepStrictEqual(unsyncedNotes(), [OTHER]);
  });

  it("stay listed when another tab saves the note without this tab's typing", () => {
    const other = markUnsyncedNote(NOTE);
    markUnsyncedNote(NOTE).typed();
    other.saved();

    assert.deepStrictEqual(unsyncedNotes(), [NOTE]);
  });

  it("are done once a later visit saves the typing it loaded, but not what came after", () => {
    const first = markUnsyncedNote(NOTE);
    first.typed();
    markUnsyncedNote(NOTE).saved();
    assert.deepStrictEqual(unsyncedNotes(), []);

    first.typed();
    const later = markUnsyncedNote(NOTE);
    first.typed();
    later.saved();
    assert.deepStrictEqual(unsyncedNotes(), [NOTE]);
  });

  it("are still listed in this tab when the browser's storage is full", () => {
    full = true;
    const mark = markUnsyncedNote(NOTE);
    mark.typed();
    assert.deepStrictEqual(unsyncedNotes(), [NOTE]);

    mark.saved();
    assert.deepStrictEqual(unsyncedNotes(), []);
  });
});
