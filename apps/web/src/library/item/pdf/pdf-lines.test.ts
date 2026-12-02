import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { inkOf } from "./pdf-ink.ts";
import { linesOf } from "./pdf-lines.ts";

interface Extra {
  readonly hasEOL?: boolean;
  readonly transform?: readonly number[];
}

const piece = (str: string, x: number, y: number, width: number, extra: Extra = {}) => ({
  dir: "ltr",
  fontName: "g_d0_f1",
  hasEOL: false,
  height: 12,
  str,
  transform: [12, 0, 0, 12, x, y],
  width,
  ...extra,
});

describe("the lines of a PDF page a person can click", () => {
  it("joins the pieces of one baseline into a line, and breaks at a new one", () => {
    const lines = linesOf(
      [
        piece("Total", 72, 700, 30),
        piece("100", 108, 700, 18),
        { type: "beginMarkedContent" },
        piece("Next line", 72, 680, 50, { hasEOL: true }),
        piece("   ", 72, 660, 10),
      ],
      { g_d0_f1: { ascent: 0.9, descent: -0.25 } },
    );

    assert.strictEqual(lines.length, 2);
    assert.partialDeepStrictEqual(lines, [
      {
        box: { bottom: 697, left: 72, right: 126, top: 710.8 },
        fontName: "g_d0_f1",
        size: 12,
        text: "Total 100",
        x: 72,
        y: 700,
      },
      { text: "Next line", y: 680 },
    ]);
    assert.deepStrictEqual(lines[0], {
      box: { bottom: 697, left: 72, right: 126, top: 710.8 },
      fontName: "g_d0_f1",
      size: 12,
      text: "Total 100",
      x: 72,
      y: 700,
    });
  });

  it("leaves turned text alone and keeps far-apart columns apart", () => {
    const lines = linesOf(
      [
        piece("Left", 72, 700, 24),
        piece("Right", 400, 700, 30),
        piece("Turned", 72, 600, 40, { transform: [0, 12, -12, 0, 72, 600] }),
      ],
      {},
    );

    assert.deepStrictEqual(
      lines.map(({ text }) => text),
      ["Left", "Right"],
    );
    assert.ok(Math.abs((lines[0]?.box.top ?? Number.NaN) - 709.6) < 0.005);
  });
});

const pixels = (colors: readonly (readonly [number, number, number])[]) =>
  new Uint8ClampedArray(colors.flatMap(([red, green, blue]) => [red, green, blue, 255]));

describe("the ink of a line", () => {
  it("takes the page's colour as the background and the strongest other as the text", () => {
    const white = [255, 255, 255] as const;

    assert.deepStrictEqual(inkOf(pixels([white, white, white, [128, 0, 0], [200, 120, 120]])), {
      background: { blue: 1, green: 1, red: 1 },
      color: { blue: 0, green: 0, red: 128 / 255 },
    });
  });

  it("writes black on a blank light box and white on a blank dark one", () => {
    assert.deepStrictEqual(inkOf(pixels([[250, 250, 250]])).color, { blue: 0, green: 0, red: 0 });
    assert.deepStrictEqual(inkOf(pixels([[10, 10, 10]])).color, { blue: 1, green: 1, red: 1 });
  });
});
