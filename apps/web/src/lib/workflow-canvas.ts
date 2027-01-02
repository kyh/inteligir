import type {
  Answer,
  WorkflowEdge,
  WorkflowGraph,
  WorkflowStep,
} from "@repo/contract/workflows/workflow-graph";
import {
  canConnect,
  isQuestion,
  stepAfter,
  STEPS_MAX,
} from "@repo/contract/workflows/workflow-graph";

const BELOW = 150;

const ASIDE = 140;

const WIDE = 270;

const TALL = 130;

const ANSWERED: readonly (Answer | null)[] = ["yes", "no"];

const THEN: readonly (Answer | null)[] = [null];

const isOf = ({ answer, from }: WorkflowEdge, step: string, way: Answer | null) =>
  from === step && answer === way;

/** The ways out of a step: two from a question, one from any other. */
export const waysOut = (step: WorkflowStep) => (isQuestion(step) ? ANSWERED : THEN);

/** Leads a way out of a step to another step, or nowhere. A way that can't be taken changes nothing. */
export const connect = (
  graph: WorkflowGraph,
  { answer, from, to }: { answer: Answer | null; from: string; to: string | null },
) => {
  const edges = graph.edges.filter((edge) => !isOf(edge, from, answer));

  if (to === null) {
    return { ...graph, edges };
  }

  const edge = { answer, from, to };

  return canConnect({ ...graph, edges }, edge) ? { ...graph, edges: [...edges, edge] } : graph;
};

/** The steps a way out could lead to. */
export const stepsToLeadTo = (graph: WorkflowGraph, from: string, answer: Answer | null) => {
  const edges = graph.edges.filter((edge) => !isOf(edge, from, answer));

  return graph.steps.filter(({ id }) => canConnect({ ...graph, edges }, { answer, from, to: id }));
};

const emptyStep = (kind: "ask" | "do" | "words", at: { id: string; x: number; y: number }) => {
  switch (kind) {
    case "ask": {
      return { ...at, kind, question: "" };
    }

    case "do": {
      return { ...at, folders: [], kind, mayRemove: false, order: "" };
    }

    case "words": {
      return { ...at, kind, words: [] };
    }

    default: {
      return kind satisfies never;
    }
  }
};

const isOver = (step: WorkflowStep, { x, y }: { x: number; y: number }) =>
  Math.abs(step.x - x) < WIDE && Math.abs(step.y - y) < TALL;

const freePlace = (graph: WorkflowGraph, x: number, y: number) => {
  let place = { x, y };

  while (graph.steps.some((step) => isOver(step, place))) {
    place = { x: place.x + WIDE, y };
  }

  return place;
};

const makeRoom = (graph: WorkflowGraph, y: number) => ({
  ...graph,
  steps: graph.steps.map((step) => (step.y >= y ? { ...step, y: step.y + BELOW } : step)),
});

/**
 * Adds an empty step below another, which leads to it by the first of its ways that leads nowhere. A
 * step with one way that is taken leads to the new one first, and that on to what came next.
 */
export const addStep = (
  graph: WorkflowGraph,
  { after, id, kind }: { after: string; id: string; kind: "ask" | "do" | "words" },
) => {
  const above = graph.steps.find((step) => step.id === after) ?? graph.steps[0];

  if (above === undefined || graph.steps.length >= STEPS_MAX) {
    return graph;
  }

  const free = waysOut(above).find((way) => stepAfter(graph, above.id, way) === null);
  const next = isQuestion(above) ? null : stepAfter(graph, above.id, null);
  const room = next === null ? graph : makeRoom(graph, next.y);
  const aside = free === "yes" ? -ASIDE : ASIDE;

  const place = freePlace(
    room,
    above.x + (isQuestion(above) ? aside : 0),
    next === null ? above.y + BELOW : next.y,
  );

  const step = emptyStep(kind, { ...place, id });
  const added = { ...room, steps: [...room.steps, step] };

  if (next !== null) {
    const [answer = null] = waysOut(step);
    const joined = connect(added, { answer: null, from: above.id, to: id });

    return connect(joined, { answer, from: id, to: next.id });
  }

  return free === undefined ? added : connect(added, { answer: free, from: above.id, to: id });
};

/** Takes a step out with the ways to and from it. The trigger stays. */
export const removeStep = (graph: WorkflowGraph, id: string) =>
  graph.steps.some((step) => step.id === id && step.kind !== "when")
    ? {
        edges: graph.edges.filter(({ from, to }) => from !== id && to !== id),
        steps: graph.steps.filter((step) => step.id !== id),
      }
    : graph;

/** Puts another step in the place of the one with its id. */
export const changeStep = (graph: WorkflowGraph, changed: WorkflowStep) => ({
  ...graph,
  steps: graph.steps.map((step) => (step.id === changed.id ? changed : step)),
});

const CARD = 110;

const MARGIN = 100;

const HEIGHT_MIN = 320;

const HEIGHT_MAX = 720;

/** How tall a canvas has to be to show every step without making them small. */
export const canvasHeight = ({ steps }: WorkflowGraph) => {
  const tops = steps.map(({ y }) => y);
  const height = Math.max(...tops) - Math.min(...tops) + CARD + MARGIN;

  return Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, height));
};

/** The parts of a list somebody writes one on each line. */
export const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
