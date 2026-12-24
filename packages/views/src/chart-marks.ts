import type { View, chartPoints } from "@repo/contract/workspace/views";

export type Point = ReturnType<typeof chartPoints>[number];

const TICKS = 4;

/**
 * Clean ticks past the largest value and the smallest, zero always among them: 0 / 5 / 10, or
 * -5 / 0 / 5 with totals below zero.
 */
export const ticksFor = (points: readonly Point[]) => {
  const values = points.map(({ value }) => value);
  const max = Math.max(...values, 0);
  const min = Math.min(...values, 0);

  if (max === min) {
    return [0, 1];
  }

  const rough = (max - min) / TICKS;
  const power = 10 ** Math.floor(Math.log10(rough));

  // Half a file is no use as a tick.
  const whole = points.every(({ value }) => Number.isInteger(value));

  const step =
    [1, 2, 2.5, 5, 10]
      .map((each) => each * power)
      .find((each) => each >= rough && (!whole || Number.isInteger(each))) ?? Math.ceil(rough);

  const below = Math.ceil(-min / step);
  const above = Math.ceil(max / step);

  return Array.from({ length: below + above + 1 }, (_, index) => (index - below) * step);
};

/** How far up the plot a value sits, from 0 at the lowest tick to 1 at the highest. */
export const heightOn = (ticks: readonly number[], value: number) => {
  const [low = 0] = ticks;
  const high = ticks.at(-1) ?? 1;

  return (value - low) / (high - low);
};

/** What the points add up to, for each one's share; null for averages, which don't add up. */
export const totalOf = (view: View, points: readonly Point[]) =>
  view.chart?.value.kind === "average" ? null : points.reduce((sum, point) => sum + point.value, 0);

/** Whether some points sit above zero and some below, which leaves no whole to share out. */
export const crossesZero = (points: readonly Point[]) =>
  points.some(({ value }) => value < 0) && points.some(({ value }) => value > 0);

/** The whole each point is a share of; null when there is none. */
export const wholeOf = (points: readonly Point[], total: number | null) =>
  total === 0 || crossesZero(points) ? null : total;

// Groups with no colour of their own take these in order; past eight the rest fold into Other.
const DONUT_ORDER = [
  "blue",
  "orange",
  "green",
  "purple",
  "pink",
  "yellow",
  "brown",
  "red",
] as const;

/** A donut's segments: the first eight groups in colour, the rest as one Other when they add up. */
export const donutPoints = (points: readonly Point[], total: number | null) => {
  const named = points.map((point, index) => ({
    ...point,
    color: point.color ?? DONUT_ORDER[index] ?? "gray",
  }));

  const rest = named.slice(DONUT_ORDER.length);

  return total === null || rest.length === 0
    ? named
    : [
        ...named.slice(0, DONUT_ORDER.length),
        {
          color: "gray",
          label: "Other",
          value: rest.reduce((sum, point) => sum + point.value, 0),
        },
      ];
};
