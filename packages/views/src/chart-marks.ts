import type { View, chartPoints } from "@repo/contract/workspace/views";

export type Point = ReturnType<typeof chartPoints>[number];

const TICKS = 4;

/** Clean ticks from zero to just above the largest value: 0 / 5 / 10, or 0 / 1 / 2 for a few files. */
export const ticksFor = (points: readonly Point[]) => {
  const max = Math.max(...points.map(({ value }) => value), 0);

  if (max <= 0) {
    return [0, 1];
  }

  const rough = max / TICKS;
  const power = 10 ** Math.floor(Math.log10(rough));

  // Half a file is no use as a tick.
  const whole = points.every(({ value }) => Number.isInteger(value));

  const step =
    [1, 2, 2.5, 5, 10]
      .map((each) => each * power)
      .find((each) => each >= rough && (!whole || Number.isInteger(each))) ?? Math.ceil(rough);

  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
};

/** What the points add up to, for each one's share; null for averages, which don't add up. */
export const totalOf = (view: View, points: readonly Point[]) =>
  view.chart?.value.kind === "average" ? null : points.reduce((sum, point) => sum + point.value, 0);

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
