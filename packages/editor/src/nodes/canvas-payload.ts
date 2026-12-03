import { z } from "zod";

import type { Parse } from "./rich-block-chrome.tsx";
import {
  CANVAS_COLS,
  CANVAS_ROWS,
  GRID_HEADER,
  isGridHeader,
  isLabelsLine,
  LABELS_PREFIX,
} from "@repo/editor/nodes/canvas-header";

const labelSchema = z.strictObject({
  col: z
    .number()
    .int()
    .min(0)
    .max(CANVAS_COLS - 1),
  id: z.string().min(1),
  row: z
    .number()
    .int()
    .min(0)
    .max(CANVAS_ROWS - 1),
  text: z.string().min(1),
});

export interface CanvasPayload {
  grid: boolean[][];
  labels: z.infer<typeof labelSchema>[];
}

export const parseCanvasPayload = (value: string) => {
  const lines = value.split("\n");
  const [headerLine, labelLine] = lines;

  if (!isGridHeader(headerLine)) {
    return {
      ok: false,
      reason: `The payload does not begin with ${GRID_HEADER}.`,
    } satisfies Parse<CanvasPayload>;
  }

  let rowStart = 1;
  let labels: CanvasPayload["labels"] = [];

  if (isLabelsLine(labelLine)) {
    if (!labelLine.endsWith("]]")) {
      return {
        ok: false,
        reason: "The labels line does not close.",
      } satisfies Parse<CanvasPayload>;
    }

    const raw = labelLine.slice(LABELS_PREFIX.length, -1);
    let json: unknown;

    try {
      json = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        reason: "The labels metadata is not valid JSON.",
      } satisfies Parse<CanvasPayload>;
    }

    const parsed = z.array(labelSchema).safeParse(json);

    if (!parsed.success) {
      return {
        ok: false,
        reason: "A label is missing id/text or sits off-grid.",
      } satisfies Parse<CanvasPayload>;
    }

    labels = parsed.data;
    rowStart = 2;
  }

  const rows = lines.slice(rowStart, rowStart + CANVAS_ROWS);

  const grid = rows.map((row) =>
    Array.from({ length: Math.min(CANVAS_COLS, row.length) }, (_, col) => {
      const cell = row[col];

      return cell !== undefined && cell !== "." && cell !== " ";
    }),
  );

  return { ok: true, payload: { grid, labels } } satisfies Parse<CanvasPayload>;
};
