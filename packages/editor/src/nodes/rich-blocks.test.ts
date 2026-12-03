import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseCanvasPayload } from "@repo/editor/nodes/canvas-payload";
import { parseChartPayload } from "@repo/editor/nodes/chart-payload";

describe(parseChartPayload.name, () => {
  it("accepts the prompt's single-series example", () => {
    const verdict = parseChartPayload(
      '{"type":"bar","title":"Requests","data":[{"label":"Mon","value":12},{"label":"Tue","value":18}]}',
    );

    assert.strictEqual(verdict.ok, true);
  });

  it("accepts the prompt's multi-series example", () => {
    const verdict = parseChartPayload(
      '{"type":"line","series":[{"name":"Desktop","data":[{"label":"Mon","value":12}]},{"name":"Web","data":[{"label":"Mon","value":8}]}]}',
    );

    assert.strictEqual(verdict.ok, true);
  });

  it("refuses stacked-bar with series (the prompt: one data array only)", () => {
    const verdict = parseChartPayload(
      '{"type":"stacked-bar","series":[{"name":"A","data":[{"label":"x","value":1}]}]}',
    );

    assert.strictEqual(verdict.ok, false);
  });

  it("refuses invalid JSON with a stated reason", () => {
    const verdict = parseChartPayload('{"type":"pie","data":not json');
    assert.deepStrictEqual(verdict, { ok: false, reason: "The payload is not valid JSON." });
  });

  it("refuses an unknown color name", () => {
    const verdict = parseChartPayload(
      '{"type":"bar","data":[{"label":"a","value":1,"color":"chartreuse"}]}',
    );

    assert.strictEqual(verdict.ok, false);
  });
});

describe(parseCanvasPayload.name, () => {
  it("accepts the prompt's complete example", () => {
    const verdict = parseCanvasPayload(
      '[inteligir:grid:v2]\n[inteligir:labels:[{"id":"research","text":"Research","col":8,"row":4}]]\n....####\n....#..#\n....####',
    );

    assert.ok(verdict.ok, "the prompt's example parses");
    assert.strictEqual(verdict.payload.labels[0]?.text, "Research");
    assert.strictEqual(verdict.payload.grid[0]?.[4], true);
    assert.strictEqual(verdict.payload.grid[0]?.[0], false);
  });

  it("accepts a labels-free grid", () => {
    assert.strictEqual(parseCanvasPayload("[inteligir:grid:v2]\n..##..").ok, true);
  });

  it("refuses a payload without the version header", () => {
    assert.strictEqual(parseCanvasPayload("..##..").ok, false);
  });

  it("refuses an off-grid label", () => {
    const verdict = parseCanvasPayload(
      '[inteligir:grid:v2]\n[inteligir:labels:[{"id":"x","text":"y","col":500,"row":0}]]\n.',
    );

    assert.strictEqual(verdict.ok, false);
  });
});
