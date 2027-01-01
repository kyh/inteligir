import { z } from "zod";

/** What a workflow can wait for. */
export const TRIGGERS = ["x", "raindrop", "page", "webhook"] as const;

const triggerSchema = z.enum(TRIGGERS);

export type Trigger = z.infer<typeof triggerSchema>;

/** The most steps a workflow has, its trigger counted. */
export const STEPS_MAX = 20;

const placed = {
  id: z.string().regex(/^[\w-]{1,40}$/u),
  x: z.number(),
  y: z.number(),
};

const whenSchema = z.strictObject({
  ...placed,
  kind: z.literal("when"),
  origin: z.uuid().nullable(),
  source: triggerSchema,
});

const wordsSchema = z.strictObject({
  ...placed,
  kind: z.literal("words"),
  words: z.array(z.string().trim().min(1).max(100)).max(50),
});

const askSchema = z.strictObject({
  ...placed,
  kind: z.literal("ask"),
  question: z.string().max(1000),
});

const doSchema = z.strictObject({
  ...placed,
  folders: z.array(z.string().trim().min(1).max(500)).max(20),
  kind: z.literal("do"),
  mayRemove: z.boolean(),
  order: z.string().max(4000),
});

const stepSchema = z.discriminatedUnion("kind", [whenSchema, wordsSchema, askSchema, doSchema]);

/**
 * A step, and where the canvas shows it: `when` is what starts the workflow, at any webhook or the one
 * in `origin`, `words` looks for words without a model, `ask` has a
 * model answer yes or no, and `do` has it carry out an order on the notes in some folders.
 */
export type WorkflowStep = z.infer<typeof stepSchema>;

const edgeSchema = z.strictObject({
  answer: z.enum(["no", "yes"]).nullable(),
  from: z.string(),
  to: z.string(),
});

/** A way from one step to the next. `answer` leads there, null from a step that gives none. */
export type WorkflowEdge = z.infer<typeof edgeSchema>;

export type Answer = NonNullable<WorkflowEdge["answer"]>;

interface Graph {
  readonly edges: readonly WorkflowEdge[];
  readonly steps: readonly WorkflowStep[];
}

/** Whether a step answers yes or no, and so leads two ways. */
export const isQuestion = ({ kind }: Pick<WorkflowStep, "kind">) =>
  kind === "ask" || kind === "words";

const reachedFrom = (edges: Graph["edges"], id: string) => {
  const reached = new Set([id]);

  // WARNING: a set takes in what is added to it while it is gone through.
  for (const at of reached) {
    for (const { from, to } of edges) {
      if (from === at) {
        reached.add(to);
      }
    }
  }

  return reached;
};

/** Whether `edge` can be added: two known steps, one way out for each answer, and never in a circle. */
export const canConnect = ({ edges, steps }: Graph, { answer, from, to }: WorkflowEdge) => {
  const source = steps.find(({ id }) => id === from);
  const target = steps.find(({ id }) => id === to);

  return (
    source !== undefined &&
    target !== undefined &&
    target.kind !== "when" &&
    isQuestion(source) === (answer !== null) &&
    !edges.some((edge) => edge.from === from && edge.answer === answer) &&
    !reachedFrom(edges, to).has(from)
  );
};

const isSound = ({ edges, steps }: Graph) =>
  new Set(steps.map(({ id }) => id)).size === steps.length &&
  steps.filter(({ kind }) => kind === "when").length === 1 &&
  edges.every((edge, index) => canConnect({ edges: edges.slice(0, index), steps }, edge));

/** A workflow's steps and how they connect. A way out that leads nowhere ends the run. */
export const workflowGraphSchema = z
  .strictObject({
    edges: z.array(edgeSchema).max(STEPS_MAX * 2),
    steps: z.array(stepSchema).min(1).max(STEPS_MAX),
  })
  .refine(isSound, "These steps don't connect");

export type WorkflowGraph = z.infer<typeof workflowGraphSchema>;

/** The step a run takes after `from`, or null when it ends there. */
export const stepAfter = ({ edges, steps }: Graph, from: string, answer: Answer | null) => {
  const edge = edges.find((candidate) => candidate.from === from && candidate.answer === answer);

  return steps.find(({ id }) => id === edge?.to) ?? null;
};

export const triggerOf = ({ steps }: Graph) => {
  for (const step of steps) {
    if (step.kind === "when") {
      return step;
    }
  }

  throw new Error("A workflow without a trigger");
};

/** What a step still needs before its workflow can be turned on, or null. */
export const missingIn = (step: WorkflowStep) => {
  switch (step.kind) {
    case "when": {
      return null;
    }

    case "words": {
      return step.words.length === 0 ? "Add the words to look for." : null;
    }

    case "ask": {
      return step.question.trim() === "" ? "Write the question." : null;
    }

    case "do": {
      if (step.order.trim() === "") {
        return "Say what to do.";
      }

      return step.folders.length === 0 ? "Choose the folders it may change." : null;
    }

    default: {
      return step satisfies never;
    }
  }
};

/** Why a workflow can't be turned on yet, or null. */
export const unready = (graph: Graph) => {
  const reached = reachedFrom(graph.edges, triggerOf(graph).id);
  const taken = graph.steps.filter(({ id }) => reached.has(id));

  if (!taken.some(({ kind }) => kind === "do")) {
    return "Connect a step that does something.";
  }

  return taken.map(missingIn).find((missing) => missing !== null) ?? null;
};
