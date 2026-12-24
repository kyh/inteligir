import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { viewSchema } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";

import { crossesZero, donutPoints, heightOn, ticksFor, totalOf, wholeOf } from "./chart-marks.ts";

const pointsOf = (...values: readonly number[]) =>
  values.map((value, index) => ({ color: null, label: `Group ${String(index)}`, value }));

const chartOf = (value: NonNullable<View["chart"]>["value"]) =>
  viewSchema.parse({
    chart: { kind: "donut", value },
    id: "0190a000-0000-7000-8000-000000000001",
    layout: "chart",
    name: "Chart",
    source: { kind: "all" },
  });

describe(ticksFor.name, () => {
  it("steps in round numbers past the largest value", () => {
    assert.deepStrictEqual(ticksFor(pointsOf(10, 4)), [0, 5, 10]);
    assert.deepStrictEqual(ticksFor(pointsOf(870, 12)), [0, 250, 500, 750, 1000]);
    assert.deepStrictEqual(ticksFor(pointsOf(0.9, 0.2)), [0, 0.25, 0.5, 0.75, 1]);
  });

  it("counts files in whole ones", () => {
    assert.deepStrictEqual(ticksFor(pointsOf(1)), [0, 1]);
    assert.deepStrictEqual(ticksFor(pointsOf(3, 1)), [0, 1, 2, 3]);
  });

  it("still draws an axis with nothing above zero", () => {
    assert.deepStrictEqual(ticksFor([]), [0, 1]);
    assert.deepStrictEqual(ticksFor(pointsOf(0)), [0, 1]);
  });

  it("reaches below zero as far as the smallest value, always through zero", () => {
    assert.deepStrictEqual(ticksFor(pointsOf(0, -4)), [-4, -3, -2, -1, 0]);
    assert.deepStrictEqual(ticksFor(pointsOf(30, -12)), [-20, 0, 20, 40]);
  });
});

describe(heightOn.name, () => {
  it("places a value between the lowest tick and the highest", () => {
    assert.strictEqual(heightOn([0, 5, 10], 5), 0.5);
    assert.strictEqual(heightOn([-20, 0, 20], 0), 0.5);
    assert.strictEqual(heightOn([-4, -2, 0], -4), 0);
  });
});

describe(totalOf.name, () => {
  it("adds up counts and totals, but not averages, which are no part of a whole", () => {
    assert.strictEqual(totalOf(chartOf({ kind: "count" }), pointsOf(1, 2)), 3);
    assert.strictEqual(totalOf(chartOf({ kind: "sum", property: "Points" }), pointsOf(1, 2)), 3);
    assert.strictEqual(
      totalOf(chartOf({ kind: "average", property: "Points" }), pointsOf(1, 2)),
      null,
    );
  });
});

describe(crossesZero.name, () => {
  it("is so only with values on both sides", () => {
    assert.ok(crossesZero(pointsOf(5, 0, -2)));
    assert.ok(!crossesZero(pointsOf(5, 0)));
    assert.ok(!crossesZero(pointsOf(0, -2)));
  });
});

describe(wholeOf.name, () => {
  it("is the total, unless values on both sides of zero leave nothing to be a share of", () => {
    assert.strictEqual(wholeOf(pointsOf(1, 2), 3), 3);
    assert.strictEqual(wholeOf(pointsOf(-1, -2), -3), -3);
    assert.strictEqual(wholeOf(pointsOf(5, -2), 3), null);
    assert.strictEqual(wholeOf(pointsOf(0), 0), null);
    assert.strictEqual(wholeOf(pointsOf(1, 2), null), null);
  });
});

describe(donutPoints.name, () => {
  const ten = pointsOf(10, 9, 8, 7, 6, 5, 4, 3, 2, 1);

  it("keeps an option's own colour and gives the others one", () => {
    const [first, second] = donutPoints(
      [{ color: "red", label: "Late", value: 2 }, ...pointsOf(1)],
      3,
    );

    assert.deepStrictEqual([first?.color, second?.color], ["red", "orange"]);
  });

  it("folds what comes after the eighth into Other, losing none of it", () => {
    const points = donutPoints(ten, 55);

    assert.strictEqual(points.length, 9);
    assert.deepStrictEqual(points.at(-1), { color: "gray", label: "Other", value: 3 });
  });

  it("keeps every average apart, since a few can't be added into one", () => {
    assert.strictEqual(donutPoints(ten, null).length, 10);
  });
});
