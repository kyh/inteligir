import { CANVAS_BLOCK_KEY, CHART_BLOCK_KEY, HTML_BLOCK_KEY } from "./dialect-node-keys.ts";

const FENCES = [
  ["inteligir-canvas", CANVAS_BLOCK_KEY],
  ["inteligir-chart", CHART_BLOCK_KEY],
  ["inteligir-html", HTML_BLOCK_KEY],
] as const;

export const RICH_FENCE_LANGS: ReadonlyMap<string, (typeof FENCES)[number][1]> = new Map(FENCES);
