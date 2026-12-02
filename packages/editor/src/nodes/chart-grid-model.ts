import type { ChartPayload } from "./chart-payload.ts";

interface ChartGridView {
  labels: string[];
  seriesNames: string[] | null;
  values: number[][];
}

export const chartGridView = (chart: ChartPayload) => {
  if ("data" in chart) {
    return {
      labels: chart.data.map((point) => point.label),
      seriesNames: null,
      values: [chart.data.map((point) => point.value)],
    } satisfies ChartGridView | null;
  }

  const labels = chart.series[0]?.data.map((point) => point.label) ?? [];

  for (const row of chart.series) {
    if (row.data.length !== labels.length) {
      return null;
    }

    if (row.data.some((point, i) => point.label !== labels[i])) {
      return null;
    }
  }

  return {
    labels,
    seriesNames: chart.series.map((row) => row.name),
    values: chart.series.map((row) => row.data.map((point) => point.value)),
  } satisfies ChartGridView | null;
};

export const emitChartPayload = (chart: ChartPayload) => JSON.stringify(chart, null, 2);

const mapPoints = (
  chart: ChartPayload,
  map: (
    points: { color?: string | undefined; label: string; value: number }[],
    column: number,
  ) => { color?: string | undefined; label: string; value: number }[],
) => {
  if ("data" in chart) {
    return { ...chart, data: map(chart.data, 0) } satisfies ChartPayload;
  }

  return {
    ...chart,
    series: chart.series.map((row, column) => ({ ...row, data: map(row.data, column) })),
  } satisfies ChartPayload;
};

export const chartWithCellValue = (
  chart: ChartPayload,
  column: number,
  row: number,
  value: number,
) =>
  mapPoints(chart, (points, pointsColumn) =>
    pointsColumn === column
      ? points.map((point, i) => (i === row ? { ...point, value } : point))
      : points,
  );

export const chartWithRowLabel = (chart: ChartPayload, row: number, label: string) =>
  mapPoints(chart, (points) => points.map((point, i) => (i === row ? { ...point, label } : point)));

export const chartWithSeriesName = (chart: ChartPayload, column: number, name: string) => {
  if ("data" in chart) {
    return chart;
  }

  return {
    ...chart,
    series: chart.series.map((row, i) => (i === column ? { ...row, name } : row)),
  } satisfies ChartPayload;
};

export const chartWithRowAdded = (chart: ChartPayload) => {
  const count = "data" in chart ? chart.data.length : (chart.series[0]?.data.length ?? 0);
  const label = `Label ${String(count + 1)}`;

  return mapPoints(chart, (points) => [...points, { label, value: 0 }]);
};

export const chartWithRowRemoved = (chart: ChartPayload, row: number) => {
  const count = "data" in chart ? chart.data.length : (chart.series[0]?.data.length ?? 0);

  if (count <= 1) {
    return null;
  }

  return mapPoints(chart, (points) => points.filter((_, i) => i !== row));
};

export const chartWithSeriesAdded: (chart: ChartPayload) => ChartPayload | null = (
  chart: ChartPayload,
) => {
  if ("data" in chart) {
    return null;
  }

  const labels = chart.series[0]?.data.map((point) => point.label) ?? [];

  return {
    ...chart,
    series: [
      ...chart.series,
      {
        data: labels.map((label) => ({ label, value: 0 })),
        name: `Series ${String(chart.series.length + 1)}`,
      },
    ],
  } satisfies ChartPayload | null;
};

export const chartWithSeriesRemoved = (chart: ChartPayload, column: number) => {
  if ("data" in chart) {
    return null;
  }

  if (chart.series.length <= 1) {
    return null;
  }

  return {
    ...chart,
    series: chart.series.filter((_, i) => i !== column),
  } satisfies ChartPayload | null;
};
