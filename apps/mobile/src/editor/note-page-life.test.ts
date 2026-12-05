import { HOLDS_ANSWER_MS } from "@repo/client/note-bodies";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { notePageLife } from "./note-page-life.ts";

beforeEach(() => {
  mock.timers.enable();
});

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

const lifeOver = (deep = false) => {
  const life = notePageLife({ deep, focus: false });
  const heard = { asked: 0, left: 0 };
  let discard: (() => void) | null = null;

  const back = () => {
    life.leave(
      () => {
        heard.left += 1;
      },
      (leaveWithout) => {
        heard.asked += 1;
        discard = leaveWithout;
      },
    );
  };

  return {
    back,
    discard: () => {
      if (discard === null) {
        throw new Error("nobody was asked to leave without the edits");
      }

      discard();
    },
    heard,
    life,
    kind: () => life.get().life.kind,
    settle: () => life.get().asked,
  };
};

describe("a note page's life", () => {
  it("lets a leave go at once while the page reads, and asks the page first while it edits", () => {
    const reading = lifeOver();
    reading.life.report("reading");
    reading.back();
    assert.deepStrictEqual(reading.heard, { asked: 0, left: 1 });
    assert.strictEqual(reading.settle(), 0);

    const set = mock.method(globalThis, "setTimeout");
    const cleared = mock.method(globalThis, "clearTimeout");
    const editing = lifeOver();
    editing.life.report("editing");
    editing.back();
    assert.strictEqual(editing.kind(), "asking");
    assert.strictEqual(editing.settle(), 1);
    assert.strictEqual(editing.heard.left, 0);
    editing.life.answer({ ask: 1, holds: true });
    assert.deepStrictEqual(editing.heard, { asked: 0, left: 1 });
    assert.strictEqual(editing.kind(), "leaving");
    assert.deepStrictEqual(
      cleared.mock.calls.map((call) => call.arguments[0]),
      set.mock.calls.map((call) => call.result),
    );
  });

  it("asks once and leaves once however many times Back is pressed", () => {
    const { back, heard, life, settle } = lifeOver();
    life.report("editing");
    back();
    back();
    assert.strictEqual(settle(), 1);
    life.answer({ ask: 1, holds: true });
    back();
    life.answer({ ask: 1, holds: true });
    assert.deepStrictEqual(heard, { asked: 0, left: 1 });
  });

  it("asks the person when the note does not hold, or the page does not answer in time, and the page again on the next Back", () => {
    const { back, heard, kind, life, settle } = lifeOver();
    life.report("editing");
    back();
    life.answer({ ask: 1, holds: false });
    assert.deepStrictEqual(heard, { asked: 1, left: 0 });
    assert.strictEqual(kind(), "editing");

    back();
    assert.strictEqual(settle(), 2);
    mock.timers.tick(HOLDS_ANSWER_MS - 1);
    assert.strictEqual(heard.asked, 1);
    mock.timers.tick(1);
    assert.deepStrictEqual(heard, { asked: 2, left: 0 });

    back();
    assert.strictEqual(settle(), 3);
    life.answer({ ask: 3, holds: true });
    assert.deepStrictEqual(heard, { asked: 2, left: 1 });

    const discarded = lifeOver();
    discarded.life.report("editing");
    discarded.back();
    discarded.life.answer({ ask: 1, holds: false });
    discarded.discard();
    assert.deepStrictEqual(discarded.heard, { asked: 1, left: 1 });
    assert.strictEqual(discarded.kind(), "leaving");
  });

  it("acts on no answer with no ask outstanding, nor on one to an earlier ask", () => {
    const { back, heard, kind, life } = lifeOver();
    life.report("editing");
    life.answer({ ask: 1, holds: true });
    assert.strictEqual(kind(), "editing");

    back();
    mock.timers.tick(HOLDS_ANSWER_MS);
    back();
    life.answer({ ask: 1, holds: true });
    assert.strictEqual(kind(), "asking");
    assert.deepStrictEqual(heard, { asked: 1, left: 0 });
  });

  it("settles an ask as held once the page says its note no longer takes edits from here", () => {
    const { back, heard, life } = lifeOver();
    life.report("editing");
    back();
    life.report("reading");
    assert.deepStrictEqual(heard, { asked: 0, left: 1 });
  });

  it("lets a deep page's web view go once the note holds, and draws it again on the way back", () => {
    const { kind, life, settle } = lifeOver();
    life.report("editing");
    life.place(true);
    assert.strictEqual(kind(), "asking");
    life.answer({ ask: settle(), holds: true });
    assert.strictEqual(kind(), "released");
    life.place(false);
    assert.strictEqual(kind(), "reading");

    life.report("reading");
    life.place(true);
    assert.strictEqual(kind(), "released");
  });

  it("asks a deep page again once the connection is back after its note did not hold", () => {
    const { kind, life, settle } = lifeOver();
    life.report("editing");
    life.place(true);
    mock.timers.tick(HOLDS_ANSWER_MS);
    assert.strictEqual(kind(), "editing");
    life.reconnected();
    assert.strictEqual(settle(), 2);
    life.answer({ ask: 2, holds: true });
    assert.strictEqual(kind(), "released");
  });

  it("makes a release being asked the leave's ask when Back comes meanwhile", () => {
    const { back, heard, life, settle } = lifeOver();
    life.report("editing");
    life.place(true);
    back();
    assert.strictEqual(settle(), 1);
    life.answer({ ask: 1, holds: true });
    assert.deepStrictEqual(heard, { asked: 0, left: 1 });
  });

  it("keeps a page drawn whose release was being asked when it comes back up", () => {
    const { kind, life } = lifeOver();
    life.report("editing");
    life.place(true);
    life.place(false);
    assert.strictEqual(kind(), "editing");
    life.answer({ ask: 1, holds: true });
    assert.strictEqual(kind(), "editing");
  });

  it("focuses a new note once, not again when its released page is drawn on the way back", () => {
    const life = notePageLife({ deep: false, focus: true });
    assert.strictEqual(life.get().focus, true);
    life.report("reading");
    assert.strictEqual(life.get().focus, true, "kept while the page stays drawn");

    life.place(true);
    assert.strictEqual(life.get().life.kind, "released");
    life.place(false);
    assert.strictEqual(life.get().life.kind, "reading");
    assert.strictEqual(life.get().focus, false);
  });
});
