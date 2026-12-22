import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createWorkspaceSelection,
  selectedIn,
  selectionAfter,
  targetOf,
} from "./workspace-selection.ts";
import type { WorkspaceSelection, SelectionGesture } from "./workspace-selection.ts";

const ORDER = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ROWS = ORDER.map((id) => ({ id }));
const WHOLE = { files: ROWS, total: ROWS.length };
const PARTLY_READ = { files: ROWS, total: 8512 };

const NONE: WorkspaceSelection = {
  anchor: null,
  focus: null,
  selected: { ids: new Set(), kind: "ids" },
};

const run = (...gestures: SelectionGesture[]) => {
  let state = NONE;

  for (const gesture of gestures) {
    state = selectionAfter(state, gesture);
  }

  return state;
};

const move = (delta: "left" | "right" | "up" | "down" | "first" | "last", extend = false) =>
  ({ columns: 3, delta, extend, kind: "move", order: ORDER }) satisfies SelectionGesture;

const names = (s: WorkspaceSelection) => selectedIn(s.selected, WHOLE).rows.map((row) => row.id);

describe("a click and its modifiers, as Finder reads them", () => {
  it("selects one file with a click, replacing what was selected", () => {
    const s = run({ kind: "click", id: "a" }, { kind: "click", id: "c" });
    assert.deepStrictEqual(names(s), ["c"]);
    assert.strictEqual(s.anchor, "c");
    assert.strictEqual(s.focus, "c");
  });

  it("adds and takes away one file with ⌘-click, keeping the rest", () => {
    const s = run(
      { kind: "click", id: "a" },
      { kind: "toggle", id: "c" },
      { kind: "toggle", id: "e" },
      { kind: "toggle", id: "a" },
    );

    assert.deepStrictEqual(names(s), ["c", "e"]);
    assert.strictEqual(s.anchor, "a");
  });

  it("extends from the anchor to the file with ⇧-click, in either direction", () => {
    assert.deepStrictEqual(
      names(run({ kind: "click", id: "b" }, { kind: "range", order: ORDER, id: "e" })),
      ["b", "c", "d", "e"],
    );

    const back = run(
      { kind: "click", id: "e" },
      { kind: "range", order: ORDER, id: "e" },
      { kind: "range", order: ORDER, id: "c" },
    );

    assert.deepStrictEqual(names(back), ["c", "d", "e"]);
    assert.strictEqual(back.anchor, "e");
    assert.strictEqual(back.focus, "c");
  });

  it("anchors a ⇧-click with nothing selected at the file itself", () => {
    assert.deepStrictEqual(names(run({ kind: "range", order: ORDER, id: "d" })), ["d"]);
  });
});

describe("the arrows over the grid's order", () => {
  it("moves the focus and the selection with it, a row at a time up and down", () => {
    const s = run({ kind: "click", id: "b" }, move("down"));
    assert.deepStrictEqual(names(s), ["e"]);
    assert.strictEqual(run({ kind: "click", id: "e" }, move("up")).focus, "b");
    assert.strictEqual(run({ kind: "click", id: "e" }, move("left")).focus, "d");
    assert.strictEqual(run({ kind: "click", id: "e" }, move("right")).focus, "f");
  });

  it("stays put past either edge", () => {
    assert.strictEqual(run({ kind: "click", id: "a" }, move("up")).focus, "a");
    assert.strictEqual(run({ kind: "click", id: "h" }, move("right")).focus, "h");
    assert.strictEqual(run({ kind: "click", id: "g" }, move("down")).focus, "g");
  });

  it("goes to either end", () => {
    assert.strictEqual(run({ kind: "click", id: "d" }, move("first")).focus, "a");
    assert.strictEqual(run({ kind: "click", id: "d" }, move("last")).focus, "h");
  });

  it("extends from the anchor with ⇧", () => {
    const s = run({ kind: "click", id: "b" }, move("right", true), move("down", true));
    assert.deepStrictEqual(names(s), ["b", "c", "d", "e", "f"]);
    assert.strictEqual(s.anchor, "b");
    assert.strictEqual(s.focus, "f");
  });

  it("starts from the first file when nothing has the focus", () => {
    assert.strictEqual(run(move("right")).focus, "a");
    assert.strictEqual(run(move("last")).focus, "h");
  });

  it("does nothing over an empty grid", () => {
    assert.deepStrictEqual(
      run({ columns: 3, delta: "down", extend: false, kind: "move", order: [] }),
      NONE,
    );
  });
});

describe("select all and clear", () => {
  it("selects the scope with ⌘A, read or not, and leaves out what a ⌘-click takes away", () => {
    const s = run({ id: "a", kind: "click" }, { kind: "all" }, { id: "c", kind: "toggle" });
    assert.deepStrictEqual(names(s), ["a", "b", "d", "e", "f", "g", "h"]);
    assert.strictEqual(selectedIn(s.selected, PARTLY_READ).count, 8511);
    assert.deepStrictEqual(names(selectionAfter(s, { id: "c", kind: "toggle" })), ORDER);
  });

  it("clears everything", () => {
    assert.deepStrictEqual(
      run({ id: "a", kind: "click" }, { kind: "all" }, { kind: "clear" }),
      NONE,
    );
  });

  it("selects nothing by an id the listing no longer shows", () => {
    const s = run({ kind: "click", id: "a" }, { kind: "toggle", id: "gone" });
    assert.deepStrictEqual(selectedIn(s.selected, WHOLE), { count: 1, rows: [{ id: "a" }] });
  });
});

describe("what a verb takes of the selection", () => {
  const everything = { kind: null, scope: { kind: "all" } } as const;

  it("is its files by id while the grid read every one of them", () => {
    const all = run({ kind: "all" }, { id: "c", kind: "toggle" });
    assert.deepStrictEqual(targetOf(all.selected, WHOLE, everything), {
      ids: ["a", "b", "d", "e", "f", "g", "h"],
      kind: "ids",
    });
    const clicked = run({ id: "b", kind: "click" });
    assert.deepStrictEqual(targetOf(clicked.selected, PARTLY_READ, everything), {
      ids: ["b"],
      kind: "ids",
    });
  });

  it("is the scope, its kind and those left out once ⌘A reaches past what the grid read", () => {
    const all = run({ kind: "all" }, { id: "c", kind: "toggle" });
    assert.deepStrictEqual(
      targetOf(all.selected, PARTLY_READ, {
        kind: "pdf",
        scope: { kind: "parent", parentId: "field" },
      }),
      {
        count: 8511,
        kind: "scope",
        swept: {
          except: ["c"],
          kinds: ["pdf"],
          scope: { kind: "parent", parentId: "field" },
        },
      },
    );
    assert.deepStrictEqual(targetOf(run({ kind: "all" }).selected, PARTLY_READ, everything), {
      count: 8512,
      kind: "scope",
      swept: { except: [], scope: { kind: "all" } },
    });
  });

  it("is the scope and those left out in Deleted, however much of it the grid read", () => {
    const all = run({ kind: "all" }, { id: "c", kind: "toggle" });
    assert.deepStrictEqual(
      targetOf(all.selected, WHOLE, { kind: null, scope: { kind: "deleted" } }),
      { count: 7, kind: "scope", swept: { except: ["c"], scope: { kind: "deleted" } } },
    );
  });

  it("is nothing while the grid still shows the listing of the scope the tab left", () => {
    assert.strictEqual(targetOf(run({ kind: "all" }).selected, PARTLY_READ, null), null);
    assert.strictEqual(targetOf(run({ id: "b", kind: "click" }).selected, WHOLE, null), null);
  });
});

describe("the store", () => {
  it("publishes a gesture's answer, and nothing for a gesture that changed nothing", () => {
    const selection = createWorkspaceSelection();
    const seen: WorkspaceSelection[] = [];
    selection.store.subscribe((state) => {
      seen.push(state);
    });
    selection.apply({ kind: "click", id: "a" });
    selection.apply({ columns: 3, delta: "down", extend: false, kind: "move", order: [] });
    assert.strictEqual(seen.length, 1);
    assert.deepStrictEqual(names(selection.store.getState()), ["a"]);
  });
});
