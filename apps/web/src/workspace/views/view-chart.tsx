import { chartPoints } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { cn } from "@repo/ui/lib/cn";
import { useState } from "react";

import { optionMarkClass } from "../properties/property-value.tsx";
import type { ViewRows } from "./view-rows.ts";

type Point = ReturnType<typeof chartPoints>[number];

const NUMBER = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

const PERCENT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0, style: "percent" });

const PLOT_HEIGHT = 240;

const BAR_MAX = 24;

/** Clean ticks from zero to just above the largest value: 0 / 5 / 10, 0 / 250 / 500. */
const ticksTo = (max: number) => {
  if (max <= 0) {
    return [0, 1];
  }

  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));

  const step =
    [1, 2, 2.5, 5, 10].map((each) => each * power).find((each) => each >= rough) ?? rough;

  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
};

const valueLabel = (view: View) => {
  const value = view.chart?.value ?? { kind: "count" };

  if (value.kind === "count") {
    return "Files";
  }

  return value.kind === "sum" ? `Total ${value.property}` : `Average ${value.property}`;
};

const Tip = ({ point, total }: { point: Point; total: number }) => (
  <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-popover px-2 py-1 text-caption whitespace-nowrap text-popover-foreground shadow-md ring-1 ring-border">
    <span className="font-semibold">{point.label}</span> · {NUMBER.format(point.value)}
    {total > 0 ? ` (${PERCENT.format(point.value / total)})` : null}
  </div>
);

const Axis = ({ ticks }: { ticks: readonly number[] }) => {
  const top = ticks.at(-1) ?? 1;

  return ticks.map((tick) => (
    <div
      key={tick}
      aria-hidden
      className="absolute inset-x-0 border-t border-border/70"
      style={{ bottom: (tick / top) * PLOT_HEIGHT }}
    >
      <span className="absolute -top-2 -left-10 w-8 text-right text-caption text-muted-foreground tabular-nums">
        {NUMBER.format(tick)}
      </span>
    </div>
  ));
};

const Columns = ({ points, total }: { points: readonly Point[]; total: number }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const ticks = ticksTo(Math.max(...points.map(({ value }) => value), 0));
  const top = ticks.at(-1) ?? 1;

  return (
    <div className="flex flex-col pl-12">
      <div className="relative" style={{ height: PLOT_HEIGHT }}>
        <Axis ticks={ticks} />
        <div className="absolute inset-0 flex items-end">
          {points.map((point, index) => (
            <div
              key={point.label}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
              onPointerEnter={() => {
                setHovered(index);
              }}
              onPointerLeave={() => {
                setHovered(null);
              }}
            >
              {hovered === index ? <Tip point={point} total={total} /> : null}
              <span className="mb-1 text-caption text-muted-foreground tabular-nums">
                {NUMBER.format(point.value)}
              </span>
              <div
                className="w-full rounded-t-[4px] bg-fluid-accent"
                style={{ height: (point.value / top) * PLOT_HEIGHT, maxWidth: BAR_MAX }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex border-t border-border pt-1">
        {points.map((point) => (
          <span
            key={point.label}
            className="flex-1 truncate px-1 text-center text-caption text-muted-foreground"
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
};

const Line = ({ points, total }: { points: readonly Point[]; total: number }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const ticks = ticksTo(Math.max(...points.map(({ value }) => value), 0));
  const top = ticks.at(-1) ?? 1;
  const xOf = (index: number) => ((index + 0.5) / Math.max(points.length, 1)) * 100;
  const yOf = (value: number) => PLOT_HEIGHT - (value / top) * PLOT_HEIGHT;

  return (
    <div className="flex flex-col pl-12">
      <div className="relative" style={{ height: PLOT_HEIGHT }}>
        <Axis ticks={ticks} />
        <svg
          className="absolute inset-0 size-full overflow-visible"
          viewBox={`0 0 100 ${String(PLOT_HEIGHT)}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <polyline
            points={points
              .map((point, index) => `${String(xOf(index))},${String(yOf(point.value))}`)
              .join(" ")}
            fill="none"
            className="stroke-fluid-accent"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map((point, index) => (
          <div
            key={point.label}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center p-2"
            style={{ left: `${String(xOf(index))}%`, top: yOf(point.value) }}
            onPointerEnter={() => {
              setHovered(index);
            }}
            onPointerLeave={() => {
              setHovered(null);
            }}
          >
            {hovered === index ? <Tip point={point} total={total} /> : null}
            <span className="block size-2.5 rounded-full bg-fluid-accent ring-2 ring-background" />
          </div>
        ))}
      </div>
      <div className="flex border-t border-border pt-1">
        {points.map((point) => (
          <span
            key={point.label}
            className="flex-1 truncate px-1 text-center text-caption text-muted-foreground"
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
};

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

const coloured = (points: readonly Point[]) => {
  const named = points.slice(0, DONUT_ORDER.length).map((point, index) => ({
    ...point,
    color: point.color ?? DONUT_ORDER[index] ?? "gray",
  }));

  const rest = points.slice(DONUT_ORDER.length);

  return rest.length === 0
    ? named
    : [
        ...named,
        {
          color: "gray",
          label: "Other",
          value: rest.reduce((sum, point) => sum + point.value, 0),
        },
      ];
};

const DONUT_R = 70;

const DONUT_WIDTH = 28;

const Donut = ({ points, total }: { points: readonly Point[]; total: number }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const circumference = 2 * Math.PI * DONUT_R;
  // A 2px gap in the surface colour between segments, in the ring's own length.
  const gap = points.length > 1 ? 2 : 0;
  const lengths = points.map((point) => (total > 0 ? (point.value / total) * circumference : 0));

  const segments = points.map((point, index) => ({
    length: Math.max((lengths[index] ?? 0) - gap, 0),
    offset: lengths.slice(0, index).reduce((sum, each) => sum + each, 0),
    point,
  }));

  return (
    <div className="flex flex-wrap items-center gap-8">
      <svg
        width={2 * (DONUT_R + DONUT_WIDTH)}
        height={2 * (DONUT_R + DONUT_WIDTH)}
        viewBox={`${String(-DONUT_R - DONUT_WIDTH)} ${String(-DONUT_R - DONUT_WIDTH)} ${String(2 * (DONUT_R + DONUT_WIDTH))} ${String(2 * (DONUT_R + DONUT_WIDTH))}`}
        role="img"
        aria-label="Donut chart"
      >
        <g transform="rotate(-90)">
          {segments.map(({ length, offset, point }, index) => (
            <circle
              key={point.label}
              r={DONUT_R}
              fill="none"
              strokeWidth={hovered === index ? DONUT_WIDTH + 4 : DONUT_WIDTH}
              strokeDasharray={`${String(length)} ${String(circumference)}`}
              strokeDashoffset={-offset}
              className={cn("stroke-current", optionMarkClass(point.color))}
              onPointerEnter={() => {
                setHovered(index);
              }}
              onPointerLeave={() => {
                setHovered(null);
              }}
            />
          ))}
        </g>
        <text
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-foreground text-title font-semibold"
        >
          {NUMBER.format(hovered === null ? total : (points[hovered]?.value ?? total))}
        </text>
      </svg>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {points.map((point, index) => (
          <li
            key={point.label}
            className={cn(
              "flex items-center gap-2 text-body",
              hovered === index && "font-semibold",
            )}
          >
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full bg-current", optionMarkClass(point.color))}
            />
            <span>{point.label}</span>
            <span className="text-muted-foreground tabular-nums">
              {NUMBER.format(point.value)}
              {total > 0 ? ` · ${PERCENT.format(point.value / total)}` : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** A chart of a view's groups: how many files each holds, or a number property added up. */
export const ViewChart = ({ view, rows }: { view: View; rows: ViewRows }) => {
  const points = chartPoints(view, rows.groups);
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const kind = view.chart?.kind ?? "bar";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
      <p className="m-0 text-body text-muted-foreground">{valueLabel(view)}</p>
      {kind === "bar" ? <Columns points={points} total={total} /> : null}
      {kind === "line" ? <Line points={points} total={total} /> : null}
      {kind === "donut" ? <Donut points={coloured(points)} total={total} /> : null}
    </div>
  );
};
