import type { WorkflowGraph, WorkflowStep } from "@repo/contract/workflows/workflow-graph";

/** Where a step is, when that makes no difference. */
export const AT = { x: 0, y: 0 };

/** Waits for a saved page. */
export const WHEN = {
  ...AT,
  id: "when",
  kind: "when",
  origin: null,
  source: "page",
} as const;

/** Files what came in under Recipes. */
export const DO = {
  ...AT,
  folders: ["Recipes"],
  id: "do",
  kind: "do" as const,
  mayRemove: false,
  order: "File it",
};

/** One step right after the trigger. */
export const straight = (step: WorkflowStep = DO) =>
  ({
    edges: [{ answer: null, from: "when", to: "do" }],
    steps: [WHEN, step],
  }) satisfies WorkflowGraph;
