import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  clearCanvasGrid,
  paintCanvasCells,
  strokeSegmentCells,
} from "@repo/editor/nodes/canvas-sketch";
import {
  chartGridView,
  chartWithCellValue,
  chartWithRowAdded,
  chartWithRowLabel,
  chartWithRowRemoved,
  chartWithSeriesAdded,
  chartWithSeriesRemoved,
  emitChartPayload,
} from "@repo/editor/nodes/chart-grid-model";
import { parseChartPayload } from "@repo/editor/nodes/chart-payload";
import { rewrite } from "@repo/editor/test-support/markdown-meaning.test-utils";

const chartOf = (payload: string) => {
  const parsed = parseChartPayload(payload);

  if (!parsed.ok) {
    throw new Error(parsed.reason);
  }

  return parsed.payload;
};

describe(chartGridView.name, () => {
  it("projects single-series and multi-series shapes", () => {
    const single = chartGridView(
      chartOf('{"type":"bar","data":[{"label":"Mon","value":12},{"label":"Tue","value":18}]}'),
    );

    assert.deepStrictEqual(single, {
      labels: ["Mon", "Tue"],
      seriesNames: null,
      values: [[12, 18]],
    });

    const multi = chartGridView(
      chartOf(
        '{"type":"line","series":[{"name":"A","data":[{"label":"Mon","value":1}]},{"name":"B","data":[{"label":"Mon","value":2}]}]}',
      ),
    );

    assert.deepStrictEqual(multi, { labels: ["Mon"], seriesNames: ["A", "B"], values: [[1], [2]] });
  });

  it("refuses misaligned series (raw-editor-only, never realigned)", () => {
    assert.strictEqual(
      chartGridView(
        chartOf(
          '{"type":"line","series":[{"name":"A","data":[{"label":"Mon","value":1}]},{"name":"B","data":[{"label":"Tue","value":2}]}]}',
        ),
      ),
      null,
    );
    assert.strictEqual(
      chartGridView(
        chartOf(
          '{"type":"line","series":[{"name":"A","data":[{"label":"Mon","value":1}]},{"name":"B","data":[{"label":"Mon","value":2},{"label":"Tue","value":3}]}]}',
        ),
      ),
      null,
    );
  });
});

describe("chart transforms preserve what the grid does not show", () => {
  const payload =
    '{"type":"bar","title":"T","options":{"showLegend":true},"data":[{"label":"a","value":1,"color":"red"},{"label":"b","value":2}]}';

  it("a cell edit keeps title, options and point colors (keys in schema order)", () => {
    const next = chartWithCellValue(chartOf(payload), 0, 0, 9);
    assert.strictEqual(
      emitChartPayload(next),
      JSON.stringify(
        {
          data: [
            { color: "red", label: "a", value: 9 },
            { label: "b", value: 2 },
          ],
          options: { showLegend: true },
          title: "T",
          type: "bar",
        },
        null,
        2,
      ),
    );
  });

  it("label edits, row add and row remove keep the rest", () => {
    const chart = chartOf(payload);
    const relabeled = chartWithRowLabel(chart, 1, "c");
    assert.deepStrictEqual("data" in relabeled ? relabeled.data[1] : null, {
      label: "c",
      value: 2,
    });

    const grown = chartWithRowAdded(chart);
    assert.strictEqual("data" in grown ? grown.data.length : 0, 3);
    assert.deepStrictEqual("data" in grown ? grown.data[2] : null, { label: "Label 3", value: 0 });

    const shrunk = chartWithRowRemoved(chart, 0);
    assert.deepStrictEqual(shrunk !== null && "data" in shrunk ? shrunk.data : null, [
      { label: "b", value: 2 },
    ]);
  });

  it("refuses removing the last row (schema min 1)", () => {
    const one = chartOf('{"type":"bar","data":[{"label":"a","value":1}]}');
    assert.strictEqual(chartWithRowRemoved(one, 0), null);
  });

  it("series add/remove exist only for the series shape", () => {
    const single = chartOf('{"type":"bar","data":[{"label":"a","value":1}]}');
    assert.strictEqual(chartWithSeriesAdded(single), null);
    assert.strictEqual(chartWithSeriesRemoved(single, 0), null);

    const multi = chartOf(
      '{"type":"line","series":[{"name":"A","color":"navy","data":[{"label":"x","value":1}]}]}',
    );

    const grown = chartWithSeriesAdded(multi);
    assert.strictEqual(grown !== null && "series" in grown ? grown.series.length : 0, 2);
    assert.deepStrictEqual(grown !== null && "series" in grown ? grown.series[1] : null, {
      data: [{ label: "x", value: 0 }],
      name: "Series 2",
    });
    assert.strictEqual(grown !== null && "series" in grown ? grown.series[0]?.color : null, "navy");
    assert.strictEqual(chartWithSeriesRemoved(multi, 0), null);
  });

  it("every transform's emit re-parses as a valid chart", () => {
    const chart = chartOf(payload);

    for (const next of [
      chartWithCellValue(chart, 0, 1, -3),
      chartWithRowLabel(chart, 0, "renamed"),
      chartWithRowAdded(chart),
    ]) {
      assert.strictEqual(parseChartPayload(emitChartPayload(next)).ok, true);
    }
  });
});

describe(paintCanvasCells.name, () => {
  const base =
    '[inteligir:grid:v2]\n[inteligir:labels:[{"id":"l","text":"L","col":2,"row":0}]]\nab.\n.x.';

  it("paints # and preserves every untouched character and the labels line", () => {
    assert.strictEqual(
      paintCanvasCells(base, [{ col: 2, row: 0 }], true),
      '[inteligir:grid:v2]\n[inteligir:labels:[{"id":"l","text":"L","col":2,"row":0}]]\nab#\n.x.',
    );
  });

  it("erases to . without normalizing neighbors", () => {
    assert.strictEqual(
      paintCanvasCells(base, [{ col: 1, row: 1 }], false),
      '[inteligir:grid:v2]\n[inteligir:labels:[{"id":"l","text":"L","col":2,"row":0}]]\nab.\n...',
    );
  });

  it("pads short rows and adds rows only as far as a painted cell requires", () => {
    assert.strictEqual(
      paintCanvasCells("[inteligir:grid:v2]\nab", [{ col: 4, row: 2 }], true),
      "[inteligir:grid:v2]\nab\n\n....#",
    );
  });

  it("ignores off-grid cells rather than clamping them", () => {
    assert.strictEqual(paintCanvasCells(base, [{ col: 120, row: 0 }], true), base);
    assert.strictEqual(paintCanvasCells(base, [{ col: 0, row: 60 }], true), base);
    assert.strictEqual(paintCanvasCells(base, [{ col: -1, row: 0 }], true), base);
  });

  it("leaves a headerless payload for the raw editor", () => {
    assert.strictEqual(paintCanvasCells("not a grid", [{ col: 0, row: 0 }], true), "not a grid");
  });
});

describe(clearCanvasGrid.name, () => {
  it("drops rows, keeps header and labels verbatim", () => {
    assert.strictEqual(
      clearCanvasGrid("[inteligir:grid:v2]\n[inteligir:labels:[]]\n##\n##"),
      "[inteligir:grid:v2]\n[inteligir:labels:[]]",
    );
    assert.strictEqual(clearCanvasGrid("[inteligir:grid:v2]\n##"), "[inteligir:grid:v2]");
  });
});

describe(strokeSegmentCells.name, () => {
  it("interpolates a fast diagonal with no gaps and no duplicates", () => {
    const cells = strokeSegmentCells({ col: 0, row: 0 }, { col: 3, row: 3 });
    assert.deepStrictEqual(cells, [
      { col: 0, row: 0 },
      { col: 1, row: 1 },
      { col: 2, row: 2 },
      { col: 3, row: 3 },
    ]);
    assert.deepStrictEqual(strokeSegmentCells({ col: 5, row: 5 }, { col: 5, row: 5 }), [
      { col: 5, row: 5 },
    ]);
  });
});

describe("untouched blocks are written as they were read", () => {
  it("chart and canvas fences round-trip unchanged", () => {
    const md =
      '```inteligir-chart\n{"type":"bar","data":[{"label":"Mon","value":12}]}\n```\n\n```inteligir-canvas\n[inteligir:grid:v2]\nab.\n.x.\n```\n';

    assert.strictEqual(rewrite(md), md);
  });
});
