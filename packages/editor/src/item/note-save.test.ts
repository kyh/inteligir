import { NodeApi } from "platejs";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { deferred } from "@repo/contract/deferred";
import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { BODY_MAX_BYTES } from "@repo/contract/workspace/workspace-wire";

import type { BodyReading } from "../headless/body/note-blocks.ts";

import type { Reach } from "../host-io.ts";
import { memoryNotes } from "../test-support/memory-notes.test-utils.ts";
import type { MemoryNotes } from "../test-support/memory-notes.test-utils.ts";
import { NoteSaver, SAVE_MAX_WAIT_MS, SAVE_PAUSE_MS, takesNoEdit } from "./note-save.ts";
import type { NoteBody, NotePage } from "./note-save.ts";

const A = "0190a000-0000-7000-8000-00000000000a";

const p = (id: string, text: string) =>
  ({
    block: { children: [{ text }], id, type: "p" },
    section: "note",
  }) satisfies BodyBlock;

const SEEDED = [p("a1", "one"), p("a2", "two")];

const textsOf = (blocks: readonly BodyBlock[] | undefined) =>
  (blocks ?? []).map(({ block }) => NodeApi.string(block));

class Editor implements NoteBody {
  blocks: readonly BodyBlock[];
  lays = true;
  holdsTooLarge = false;

  constructor(blocks: readonly BodyBlock[]) {
    this.blocks = blocks;
  }

  readonly mine = () => {
    const blocks = [...this.blocks];

    const reading: BodyReading = this.holdsTooLarge
      ? { blocks, kind: "partial" }
      : { blocks, kind: "whole" };

    return reading;
  };

  readonly lay = (blocks: readonly BodyBlock[]) => {
    if (this.lays) {
      this.blocks = blocks;
    }

    return this.lays;
  };
}

const fakeReach = (online: boolean) => {
  const listeners = new Set<() => void>();
  let now = online;

  const reach: Reach = {
    get: () => now,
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
      now = next;

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

const savers: NoteSaver[] = [];

const pageEvents = new EventTarget();
const windowEvents = new EventTarget();
let visibility: DocumentVisibilityState = "visible";

const page: NotePage = {
  document: {
    addEventListener: pageEvents.addEventListener.bind(pageEvents),
    removeEventListener: pageEvents.removeEventListener.bind(pageEvents),
    get visibilityState() {
      return visibility;
    },
  },
  window: windowEvents,
};

const goBehind = () => {
  visibility = "hidden";
  pageEvents.dispatchEvent(new Event("visibilitychange"));
};

const openView = (saver: NoteSaver) => {
  const view = saver.view();

  if (view.kind !== "open") {
    throw new Error(`the note is ${view.kind}`);
  }

  return view;
};

interface Opened {
  readonly notes: MemoryNotes;
  readonly saver: NoteSaver;
  readonly editor: Editor;
  readonly online: (next: boolean) => void;
  readonly type: (id: string, text: string) => void;
}

const open = async (options: { readonly online?: boolean; readonly deleted?: boolean } = {}) => {
  const notes = memoryNotes();
  notes.seed(A, SEEDED, { deleted: options.deleted ?? false, title: "Plans" });
  const reach = fakeReach(options.online ?? true);
  const saver = new NoteSaver(A, notes.host(reach.reach), page);
  savers.push(saver);
  saver.start();
  await advanceTimers(0);
  const editor = new Editor(openView(saver).blocks);
  saver.bind(editor);

  return {
    editor,
    notes,
    online: reach.set,
    saver,
    type: (id, text) => {
      editor.blocks = editor.blocks.map((one) => (one.block.id === id ? p(id, text) : one));
      saver.edited();
    },
  } satisfies Opened;
};

beforeEach(() => {
  mock.timers.enable();
  visibility = "visible";
});

afterEach(() => {
  for (const saver of savers.splice(0)) {
    saver.close();
  }

  mock.timers.reset();
});

describe("an open note's saves", () => {
  it("saves a second after the last edit, and not before", async () => {
    const { notes, saver, type } = await open();
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS - 1);
    assert.strictEqual(notes.sent.length, 0);
    assert.strictEqual(saver.unsaved(), true);
    await advanceTimers(1);
    assert.strictEqual(notes.sent.length, 1);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two"]);
    assert.strictEqual(notes.note(A)?.version, 2);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("saves at most five seconds after the first unsaved edit while typing goes on", async () => {
    const { notes, type } = await open();

    for (let at = 0; at < SAVE_MAX_WAIT_MS; at += SAVE_PAUSE_MS / 2) {
      type("a1", `one ${String(at)}`);
      await advanceTimers(SAVE_PAUSE_MS / 2);
    }

    assert.strictEqual(notes.sent.length, 1);
    assert.deepStrictEqual(textsOf(notes.sent[0]?.save.blocks), ["one 4500", "two"]);
  });

  it("keeps one save in flight, and sends what was typed meanwhile over the version it made", async () => {
    const { notes, type } = await open();
    notes.gate("hold");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    type("a2", "two!");
    await advanceTimers(SAVE_MAX_WAIT_MS * 2);
    assert.strictEqual(notes.sent.length, 1);
    notes.gate("answer");
    notes.release();
    await advanceTimers(0);
    assert.deepStrictEqual(
      notes.sent.map(({ save }) => save.baseVersion),
      [1, 2],
    );
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two!"]);
    assert.strictEqual(notes.note(A)?.version, 3);
  });

  it("merges a save over an older version with what was saved elsewhere, and saves the merge", async () => {
    const { editor, notes, saver, type } = await open();
    type("a1", "one, mine");
    notes.saveElsewhere(A, [p("a1", "one"), p("a2", "two, theirs")]);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one, mine", "two, theirs"]);
    assert.strictEqual(notes.note(A)?.version, 3);
    assert.deepStrictEqual(textsOf(editor.blocks), ["one, mine", "two, theirs"]);
    assert.strictEqual(openView(saver).notice, null);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("saves a merge its editor could not lay once the body drawn anew is bound", async () => {
    const { editor, notes, saver, type } = await open();
    editor.lays = false;
    type("a1", "one, mine");
    notes.saveElsewhere(A, [p("a1", "one"), p("a2", "two, theirs")]);
    await advanceTimers(SAVE_PAUSE_MS);
    const view = openView(saver);
    assert.strictEqual(view.drawn, 2);
    assert.deepStrictEqual(textsOf(view.blocks), ["one, mine", "two, theirs"]);
    saver.bind(new Editor(view.blocks));
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one, mine", "two, theirs"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("stops, read-only, on a block changed here and elsewhere apart, until the latest is shown", async () => {
    const { notes, saver, type } = await open();
    type("a1", "one, mine");
    notes.saveElsewhere(A, [p("a1", "one, theirs"), p("a2", "two")]);
    await advanceTimers(SAVE_PAUSE_MS);
    const view = openView(saver);
    assert.strictEqual(view.notice, "conflict");
    assert.strictEqual(takesNoEdit(view.notice), true);
    assert.strictEqual(saver.unsaved(), true);
    assert.partialDeepStrictEqual(saver.mine(), { title: "Plans" });
    assert.deepStrictEqual(textsOf(saver.mine()?.blocks), ["one, mine", "two"]);
    await advanceTimers(SAVE_MAX_WAIT_MS * 2);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one, theirs", "two"]);

    saver.showLatest();
    const latest = openView(saver);
    assert.ok(latest.drawn > view.drawn);
    assert.deepStrictEqual(textsOf(latest.blocks), ["one, theirs", "two"]);
    assert.strictEqual(latest.notice, null);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("saves now as the agent edits the note, what it saves laid in while nothing is typed, until its edit ends", async () => {
    const { editor, notes, saver, type } = await open();
    type("a2", "two, mine");
    saver.agentEditing("call-1");
    assert.strictEqual(notes.sent.length, 1);
    await advanceTimers(0);
    assert.strictEqual(openView(saver).notice, "agent");
    assert.strictEqual(takesNoEdit(openView(saver).notice), false);
    notes.saveElsewhere(A, [p("a1", "one, the agent's"), p("a2", "two, mine")]);
    await advanceTimers(SAVE_MAX_WAIT_MS * 2);
    assert.strictEqual(openView(saver).notice, "agent");
    assert.deepStrictEqual(textsOf(editor.blocks), ["one, the agent's", "two, mine"]);

    saver.agentEdited("call-1");
    await advanceTimers(0);
    assert.strictEqual(openView(saver).notice, null);
    assert.deepStrictEqual(textsOf(editor.blocks), ["one, the agent's", "two, mine"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("keeps every keystroke typed while the agent edits, saving none until its edit ends, then merged into it", async () => {
    const { editor, notes, saver, type } = await open();
    saver.agentEditing("call-1");
    const burst = " typed while the agent wrote";

    for (let typed = 1; typed <= burst.length; typed += 1) {
      type("a2", `two${burst.slice(0, typed)}`);
      await advanceTimers(50);

      if (typed === 10) {
        notes.saveElsewhere(A, [p("a1", "one, the agent's"), p("a2", "two")]);
      }
    }

    await advanceTimers(SAVE_MAX_WAIT_MS * 2);
    assert.strictEqual(notes.sent.length, 0);
    assert.strictEqual(saver.unsaved(), true);

    saver.agentEdited("call-1");
    await advanceTimers(SAVE_MAX_WAIT_MS);
    const both = ["one, the agent's", `two${burst}`];
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), both);
    assert.deepStrictEqual(textsOf(editor.blocks), both);
    assert.strictEqual(openView(saver).notice, null);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("takes edits with no connection, keeps them on the device, and saves them once it is back", async () => {
    const { notes, online, saver, type } = await open();
    type("a1", "one!");
    online(false);
    assert.strictEqual(openView(saver).notice, "offline");
    assert.strictEqual(takesNoEdit(openView(saver).notice), false);
    await advanceTimers(SAVE_MAX_WAIT_MS * 2);
    type("a1", "one!!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 0);
    assert.deepStrictEqual(textsOf(notes.kept(A)?.blocks), ["one!!", "two"]);
    assert.strictEqual(saver.unloadLoses(), false);
    assert.strictEqual(await saver.holds(), true);
    online(true);
    assert.strictEqual(openView(saver).notice, null);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!!", "two"]);
    assert.strictEqual(notes.kept(A), null);
  });

  it("says a leave loses what was typed with no connection when the device would not keep it", async () => {
    const { notes, online, saver, type } = await open();
    online(false);
    notes.fillDevice();
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.kept(A), null);
    assert.strictEqual(saver.unloadLoses(), true);
    assert.strictEqual(await saver.holds(), false);
  });

  it("keeps what was typed under the agent's edit once it ends with no connection", async () => {
    const { notes, online, saver, type } = await open();
    saver.agentEditing("call-1");
    online(false);
    type("a1", "one!");
    await advanceTimers(SAVE_MAX_WAIT_MS);
    saver.agentEdited("call-1");
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.deepStrictEqual(textsOf(notes.kept(A)?.blocks), ["one!", "two"]);
  });

  it("reopens what a closed page kept, with no connection too, and merges it over what saved meanwhile", async () => {
    const first = await open();
    first.online(false);
    first.type("a1", "one, offline");
    await advanceTimers(SAVE_PAUSE_MS);
    first.saver.close();
    const reach = fakeReach(false);
    const again = new NoteSaver(A, first.notes.host(reach.reach), page);
    savers.push(again);
    again.start();
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(openView(again).blocks), ["one, offline", "two"]);
    await first.notes
      .host(fakeReach(true).reach)
      .save({ baseVersion: 1, blocks: [p("a1", "one"), p("a2", "two, elsewhere")], id: A }, false);
    const editor = new Editor(openView(again).blocks);
    again.bind(editor);
    reach.set(true);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(first.notes.note(A)?.blocks), [
      "one, offline",
      "two, elsewhere",
    ]);
    assert.strictEqual(first.notes.kept(A), null);
  });

  it("opens with no connection from what the host still reads, and stalls on nothing", async () => {
    const notes = memoryNotes();
    notes.seed(A, SEEDED);
    const reach = fakeReach(false);
    const saver = new NoteSaver(A, notes.host(reach.reach), page);
    savers.push(saver);
    saver.start();
    await advanceTimers(0);
    assert.deepStrictEqual(saver.view(), { kind: "opening", stalled: true });
    reach.set(true);
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(openView(saver).blocks), ["one", "two"]);
  });

  it("tries a save the network failed again, and answers a leave meanwhile that it is not held", async () => {
    const { notes, saver, type } = await open();
    notes.gate("fail");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 1);
    assert.strictEqual(await saver.holds(), false);
    notes.gate("answer");
    await advanceTimers(2000);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two"]);
    assert.strictEqual(await saver.holds(), true);
  });

  it("waits longer before each try of a save the network keeps failing, and starts over once one saves", async () => {
    const { notes, type } = await open();
    const sent = () => notes.sent.length;
    notes.gate("fail");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(sent(), 1);
    await advanceTimers(1000);
    assert.strictEqual(sent(), 2);
    await advanceTimers(1999);
    assert.strictEqual(sent(), 2);
    await advanceTimers(1);
    assert.strictEqual(sent(), 3);
    notes.gate("answer");
    await advanceTimers(5000);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two"]);
    notes.gate("fail");
    type("a1", "one!!");
    await advanceTimers(SAVE_PAUSE_MS);
    const failed = sent();
    await advanceTimers(1000);
    assert.strictEqual(sent(), failed + 1);
  });

  it("tries a failed save again though a key is typed while it waits", async () => {
    const { notes, saver, type } = await open();
    notes.gate("fail");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 1);
    notes.gate("answer");
    type("a1", "one!!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!!", "two"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("tries a failed save again though the note is saved elsewhere while it waits, and merges", async () => {
    const { notes, saver, type } = await open();
    notes.gate("fail");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 1);
    notes.gate("answer");
    notes.saveElsewhere(A, [p("a1", "one"), p("a2", "two, theirs")]);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two, theirs"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("keeps typing on the device within the pause once a failed save meets no connection", async () => {
    const { notes, online, saver, type } = await open();
    notes.gate("fail");
    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 1);
    online(false);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.kept(A)?.blocks), ["one!", "two"]);
    type("a1", "one!!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.kept(A)?.blocks), ["one!!", "two"]);
    assert.strictEqual(saver.unloadLoses(), false);
    assert.strictEqual(notes.sent.length, 1);
    notes.gate("answer");
    online(true);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!!", "two"]);
    assert.strictEqual(notes.kept(A), null);
  });

  it("holds a leave while a pasted file is kept, and counts none for a note that takes no edit", async () => {
    const { notes, saver } = await open();
    const file = deferred();
    saver.keepsFile(file.promise);
    assert.strictEqual(saver.unsaved(), true);
    assert.strictEqual(saver.unloadLoses(), true);
    let held: boolean | null = null;
    void saver.holds().then((answer) => {
      held = answer;

      return answer;
    });
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.strictEqual(held, null);
    file.resolve();
    await advanceTimers(0);
    assert.strictEqual(held, true);
    assert.strictEqual(saver.unsaved(), false);
    notes.setDeleted(A, true);
    await advanceTimers(0);
    saver.keepsFile(deferred().promise);
    assert.strictEqual(saver.unsaved(), false);
    assert.strictEqual(await saver.holds(), true);
  });

  it("holds a note in Deleted read-only, and takes edits again once it is restored", async () => {
    const { notes, saver } = await open({ deleted: true });
    assert.strictEqual(openView(saver).notice, "deleted");
    notes.setDeleted(A, false);
    await advanceTimers(0);
    assert.strictEqual(openView(saver).notice, null);
  });

  it("lays a body saved elsewhere in place while nothing typed here is unsaved", async () => {
    const { editor, notes, saver } = await open();
    notes.saveElsewhere(A, [p("a1", "one"), p("a2", "two"), p("a3", "three")]);
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(editor.blocks), ["one", "two", "three"]);
    assert.strictEqual(openView(saver).drawn, 1);
  });

  it("stops saving a note naming a file the workspace doesn't hold, still taking edits, until the file is gone", async () => {
    const { editor, notes, saver, type } = await open();
    notes.loseFileOf("a3");
    editor.blocks = [...editor.blocks, p("a3", "a file")];
    saver.edited();
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 1);
    assert.strictEqual(openView(saver).notice, "file-missing");
    assert.strictEqual(takesNoEdit("file-missing"), false);
    await advanceTimers(SAVE_MAX_WAIT_MS * 4);
    assert.strictEqual(notes.sent.length, 1);
    assert.strictEqual(saver.unsaved(), true);

    type("a1", "one!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 2);
    assert.strictEqual(openView(saver).notice, "file-missing");
    editor.blocks = editor.blocks.filter(({ block }) => block.id !== "a3");
    saver.edited();
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(openView(saver).notice, null);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("stops saving past the most a note holds, still taking edits, until it is shorter", async () => {
    const { notes, saver, type } = await open();
    type("a1", "x".repeat(BODY_MAX_BYTES));
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(notes.sent.length, 0);
    assert.strictEqual(openView(saver).notice, "full");
    assert.strictEqual(takesNoEdit("full"), false);
    type("a1", "short again");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(openView(saver).notice, null);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["short again", "two"]);
  });

  it("stops saving while a block is too large to store, never sending the note without it", async () => {
    const { editor, notes, saver } = await open();
    editor.holdsTooLarge = true;
    saver.edited();
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.strictEqual(notes.sent.length, 0);
    assert.strictEqual(openView(saver).notice, "too-large");
    assert.strictEqual(takesNoEdit("too-large"), false);
    assert.strictEqual(saver.unsaved(), true);
    assert.strictEqual(saver.unloadLoses(), true);
    assert.strictEqual(await saver.holds(), false);
    editor.holdsTooLarge = false;
    editor.blocks = [p("a1", "one, split"), p("a2", "two")];
    saver.edited();
    await advanceTimers(SAVE_PAUSE_MS);
    assert.strictEqual(openView(saver).notice, null);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one, split", "two"]);
  });

  it("keeps nothing on the device while a block is too large to store, with no connection", async () => {
    const { editor, notes, online, saver, type } = await open();
    online(false);
    editor.holdsTooLarge = true;
    type("a2", "two!");
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.strictEqual(notes.kept(A), null);
    assert.strictEqual(openView(saver).notice, "too-large");
    assert.strictEqual(saver.unloadLoses(), true);
    assert.strictEqual(await saver.holds(), false);
  });
});

describe("an open note whose surface is taken down and put back", () => {
  it("opens once when put back while it was still opening", async () => {
    const notes = memoryNotes();
    notes.seed(A, SEEDED);
    const saver = new NoteSaver(A, notes.host(fakeReach(true).reach), page);
    savers.push(saver);
    saver.start();
    saver.close();
    saver.start();
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(openView(saver).blocks), ["one", "two"]);
    assert.strictEqual(openView(saver).drawn, 1);
  });

  it("keeps saving once put back, over the version the save its close sent made", async () => {
    const { editor, notes, saver, type } = await open();
    notes.gate("hold");
    type("a1", "one!");
    saver.close();
    assert.strictEqual(notes.sent.length, 1);
    saver.bind(editor);
    saver.start();
    notes.gate("answer");
    notes.release();
    await advanceTimers(SAVE_MAX_WAIT_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two"]);
    assert.strictEqual(saver.unsaved(), false);
    type("a2", "two!");
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["one!", "two!"]);
    assert.deepStrictEqual(
      notes.sent.map(({ save }) => save.baseVersion),
      [1, 2],
    );
    assert.strictEqual(saver.unsaved(), false);
  });

  it("reopens without waiting for an old refresh and ignores its late missing answer", async () => {
    const notes = memoryNotes();
    notes.seed(A, SEEDED);
    const host = notes.host(fakeReach(true).reach);
    const pending = deferred<null>();
    let hold = false;

    const saver = new NoteSaver(
      A,
      {
        ...host,
        read: async (id) => await (hold ? pending.promise : host.read(id)),
      },
      page,
    );

    savers.push(saver);
    saver.start();
    await advanceTimers(0);
    const editor = new Editor(openView(saver).blocks);
    saver.bind(editor);
    hold = true;
    saver.agentEditing("edit");
    saver.agentEdited("edit");
    saver.close();
    notes.saveElsewhere(A, [p("a1", "newer")]);
    hold = false;
    saver.bind(editor);
    saver.start();
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(editor.blocks), ["newer"]);
    pending.resolve(null);
    await advanceTimers(0);
    assert.strictEqual(saver.view().kind, "open");
    assert.deepStrictEqual(textsOf(editor.blocks), ["newer"]);
  });

  it("reads what was saved elsewhere while it was down", async () => {
    const { editor, notes, saver } = await open();
    saver.close();
    notes.saveElsewhere(A, [p("a1", "one"), p("a2", "two"), p("a3", "three")]);
    saver.bind(editor);
    saver.start();
    await advanceTimers(0);
    assert.deepStrictEqual(textsOf(editor.blocks), ["one", "two", "three"]);
    assert.strictEqual(openView(saver).drawn, 1);
  });
});

describe("an open note as its page goes", () => {
  it("saves at once as the page goes behind, to outlive the page", async () => {
    const { notes, type } = await open();
    type("a1", "one!");
    goBehind();
    assert.strictEqual(notes.sent.length, 1);
    assert.partialDeepStrictEqual(notes.sent, [{ outlives: true }]);
  });

  it("sends a note too long to outlive the page plainly, and says a close would lose it", async () => {
    const { notes, saver, type } = await open();
    type("a1", "x".repeat(61 * 1024));
    assert.strictEqual(saver.unloadLoses(), true);
    goBehind();
    assert.strictEqual(notes.sent.length, 1);
    assert.partialDeepStrictEqual(notes.sent, [{ outlives: false }]);
  });

  it("says a close would lose nothing while a small note's save can outlive it", async () => {
    const { saver, type } = await open();
    assert.strictEqual(saver.unloadLoses(), false);
    type("a1", "one!");
    assert.strictEqual(saver.unloadLoses(), false);
  });

  it("ignores a late answer to the save replaced when the page closed", async () => {
    const { notes, saver, type } = await open();
    notes.gate("hold");
    type("a1", "x".repeat(61 * 1024));
    await advanceTimers(SAVE_PAUSE_MS);
    notes.gate("answer");
    type("a1", "short");
    windowEvents.dispatchEvent(new Event("pagehide"));
    await advanceTimers(0);
    assert.strictEqual(saver.unsaved(), false);

    type("a2", "newer");
    notes.release();
    await advanceTimers(0);
    assert.strictEqual(saver.unsaved(), true);
    await advanceTimers(SAVE_PAUSE_MS);
    assert.deepStrictEqual(textsOf(notes.note(A)?.blocks), ["short", "newer"]);
    assert.strictEqual(saver.unsaved(), false);
  });

  it("sends what is unsaved to outlive the page as it goes, over a plain save in flight", async () => {
    const { notes, type } = await open();
    notes.gate("hold");
    type("a1", "x".repeat(61 * 1024));
    await advanceTimers(SAVE_PAUSE_MS);
    type("a1", "one, short");
    windowEvents.dispatchEvent(new Event("pagehide"));
    assert.deepStrictEqual(
      notes.sent.map(({ outlives }) => outlives),
      [false, true],
    );
    assert.deepStrictEqual(textsOf(notes.sent[1]?.save.blocks), ["one, short", "two"]);
  });
});
