import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { diffLines } from "./line-diff.ts";
import type { DiffHunk, DiffLinesOptions } from "./line-diff.ts";

const apply = (base: readonly string[], side: readonly string[], hunks: readonly DiffHunk[]) => {
  const out: string[] = [];
  let at = 0;

  for (const hunk of hunks) {
    out.push(...base.slice(at, hunk.baseStart), ...side.slice(hunk.sideStart, hunk.sideEnd));
    at = hunk.baseEnd;
  }

  out.push(...base.slice(at));

  return out;
};

const expectTrueDiff = (
  base: readonly string[],
  side: readonly string[],
  hunks: readonly DiffHunk[],
) => {
  assert.deepStrictEqual(apply(base, side, hunks), side);

  for (let i = 1; i < hunks.length; i += 1) {
    const prev = hunks[i - 1];
    const next = hunks[i];

    if (prev && next) {
      assert.ok(next.baseStart > prev.baseEnd);
    }
  }
};

const expectRoundTrip = (baseText: string, sideText: string) => {
  const base = baseText.split("\n");
  const side = sideText.split("\n");
  expectTrueDiff(base, side, diffLines(base, side).hunks);
};

const editCount = (hunks: readonly DiffHunk[]) =>
  hunks.reduce(
    (sum, hunk) => sum + (hunk.baseEnd - hunk.baseStart) + (hunk.sideEnd - hunk.sideStart),
    0,
  );

const shortestEditCount = (a: readonly string[], b: readonly string[]) => {
  let previous = Array.from({ length: b.length + 1 }, () => 0);

  for (const line of a) {
    const row = [0];

    for (const [j, other] of b.entries()) {
      row.push(
        line === other ? (previous[j] ?? 0) + 1 : Math.max(previous[j + 1] ?? 0, row[j] ?? 0),
      );
    }

    previous = row;
  }

  return a.length + b.length - 2 * (previous[b.length] ?? 0);
};

const seededLines = (seed: number) => {
  let state = seed;

  const next = (bound: number) => {
    state = (state * 48_271) % 2_147_483_647;

    return state % bound;
  };

  return () => Array.from({ length: next(9) }, () => "abc".charAt(next(3)));
};

const distinctLines = (count: number, label: string) =>
  Array.from({ length: count }, (_, index) => `${label} ${String(index)}`);

const within = (maxEditDistance: number) => ({ maxEditDistance }) satisfies DiffLinesOptions;

describe(diffLines.name, () => {
  it("answers no hunks for identical input", () => {
    assert.deepStrictEqual(diffLines(["a", "b"], ["a", "b"]), { hunks: [], kind: "minimal" });
  });

  it("round-trips edits, inserts, deletes and rewrites", () => {
    expectRoundTrip("a\nb\nc\n", "a\nB\nc\n");
    expectRoundTrip("a\nb\nc\n", "a\nb\nx\nc\n");
    expectRoundTrip("a\nb\nc\n", "a\nc\n");
    expectRoundTrip("a\nb\nc\n", "x\ny\n");
    expectRoundTrip("", "whole\nnew\n");
    expectRoundTrip("gone\n", "");
    expectRoundTrip("a\nb", "a\nb\n");
    expectRoundTrip("a\nb\n", "a\nb");
  });

  it("keeps repeated lines aligned", () => {
    expectRoundTrip("-\nitem\n-\nitem\n-\n", "-\nitem edited\n-\nitem\n-\nmore\n");
  });

  it("reports the minimal hunk for a single-line edit", () => {
    const { hunks } = diffLines(["a", "b", "c"], ["a", "B", "c"]);
    assert.deepStrictEqual(hunks, [{ baseEnd: 2, baseStart: 1, sideEnd: 2, sideStart: 1 }]);
  });

  for (const [base, side, expected] of [
    [
      ["x", "y"],
      ["y", "x"],
      [
        { baseEnd: 1, baseStart: 0, sideEnd: 0, sideStart: 0 },
        { baseEnd: 2, baseStart: 2, sideEnd: 2, sideStart: 1 },
      ],
    ],
    [
      ["a", "a"],
      ["b", "a", "b", "a"],
      [
        { baseEnd: 0, baseStart: 0, sideEnd: 1, sideStart: 0 },
        { baseEnd: 1, baseStart: 1, sideEnd: 3, sideStart: 2 },
      ],
    ],
    [
      ["a", "b", "c", "a", "b", "b", "a"],
      ["c", "b", "a", "b", "a", "c"],
      [
        { baseEnd: 2, baseStart: 0, sideEnd: 0, sideStart: 0 },
        { baseEnd: 3, baseStart: 3, sideEnd: 2, sideStart: 1 },
        { baseEnd: 6, baseStart: 5, sideEnd: 4, sideStart: 4 },
        { baseEnd: 7, baseStart: 7, sideEnd: 6, sideStart: 5 },
      ],
    ],
    [
      ["", "a", "", "b", "", "c", ""],
      ["", "b", "", "", "a", "", "c"],
      [
        { baseEnd: 3, baseStart: 1, sideEnd: 1, sideStart: 1 },
        { baseEnd: 6, baseStart: 5, sideEnd: 3, sideStart: 3 },
        { baseEnd: 7, baseStart: 7, sideEnd: 7, sideStart: 4 },
      ],
    ],
  ] as const) {
    it(`pins the tie-break between equal-cost diffs: ${JSON.stringify(base)} against ${JSON.stringify(side)}`, () => {
      assert.deepStrictEqual(diffLines(base, side), { hunks: expected, kind: "minimal" });
    });
  }

  it("answers a shortest true diff for every small input", () => {
    const draw = seededLines(7);

    for (let round = 0; round < 2000; round += 1) {
      const base = draw();
      const side = draw();
      const diff = diffLines(base, side);
      assert.strictEqual(diff.kind, "minimal");
      expectTrueDiff(base, side, diff.hunks);
      assert.strictEqual(editCount(diff.hunks), shortestEditCount(base, side));
    }
  });
});

describe("the edit budget", () => {
  it("walks an input exactly at the budget and gives up one edit past it", () => {
    assert.strictEqual(diffLines(["a", "b"], ["x", "y"], within(4)).kind, "minimal");
    assert.strictEqual(diffLines(["a", "b"], ["x", "y"], within(3)).kind, "overBudget");
  });

  it("answers one hunk over the span between the shared ends once the budget is passed", () => {
    const base = ["head", "a", "keep", "b", "tail"];
    const side = ["head", "A", "keep", "B", "tail"];
    const diff = diffLines(base, side, within(3));
    assert.deepStrictEqual(diff, {
      hunks: [{ baseEnd: 4, baseStart: 1, sideEnd: 4, sideStart: 1 }],
      kind: "overBudget",
    });
    expectTrueDiff(base, side, diff.hunks);
  });

  it("gives up on two long notes that share nothing without walking them", () => {
    const base = distinctLines(5000, "old");
    const side = distinctLines(5000, "new");
    const diff = diffLines(base, side);
    assert.deepStrictEqual(diff, {
      hunks: [{ baseEnd: 5000, baseStart: 0, sideEnd: 5000, sideStart: 0 }],
      kind: "overBudget",
    });
  });

  it("walks 20k lines with a thousand scattered edits inside the heap ceiling", () => {
    const base = distinctLines(20_000, "line");
    const side = base.map((line, index) => (index % 20 === 10 ? `${line} edited` : line));
    const diff = diffLines(base, side);
    assert.strictEqual(diff.kind, "minimal");
    assert.strictEqual(diff.hunks.length, 1000);
    expectTrueDiff(base, side, diff.hunks);
  });
});
