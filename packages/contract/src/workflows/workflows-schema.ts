import { z } from "zod";

import { workflowGraphSchema } from "./workflow-graph.ts";

const workflowNameSchema = z
  .string()
  .trim()
  .min(1, "Name the workflow")
  .max(80, "Name is too long");

export const workflowIdInput = z.strictObject({ id: z.uuid() });

export const createWorkflowInput = z.strictObject({
  graph: workflowGraphSchema,
  name: workflowNameSchema,
});

export const saveWorkflowInput = createWorkflowInput.extend({ id: z.uuid() });

export const turnWorkflowInput = z.strictObject({ id: z.uuid(), on: z.boolean() });

const runStateSchema = z.enum(["done", "failed", "running", "undone", "waiting"]);

export type RunState = z.infer<typeof runStateSchema>;

/** One thing a step did to a note. `to` is where a moved one went. */
export const deedSchema = z.object({
  did: z.enum(["changed", "made", "moved", "removed"]),
  path: z.string(),
  to: z.string().nullable(),
});

export type Deed = z.infer<typeof deedSchema>;

const runSchema = z.object({
  at: z.date(),
  event: z.object({ path: z.string().nullable(), title: z.string() }).nullable(),
  id: z.string(),
  isTrial: z.boolean(),
  problem: z.string().nullable(),
  state: runStateSchema,
  steps: z.array(
    z.object({
      answer: z.enum(["no", "yes"]).nullable(),
      deeds: z.array(deedSchema),
      said: z.string(),
      stepId: z.string(),
    }),
  ),
});

/** An event taken through a workflow. A trial changes nothing: its deeds are what it would do. */
export type WorkflowRun = z.infer<typeof runSchema>;

const workflowSummarySchema = z.object({
  id: z.string(),
  isOn: z.boolean(),
  lastRun: z.object({ at: z.date(), state: runStateSchema }).nullable(),
  name: z.string(),
  problem: z.string().nullable(),
  trigger: workflowGraphSchema.shape.steps.element,
});

export type WorkflowSummary = z.infer<typeof workflowSummarySchema>;

const spendingSchema = z.object({ limit: z.number(), spent: z.number() });

/** `spending` is what workflows had the model do this month, in dollars, and the most they may. */
export const workflowListSchema = z.object({
  spending: spendingSchema,
  workflows: z.array(workflowSummarySchema),
});

export const workflowSchema = z.object({
  graph: workflowGraphSchema,
  id: z.string(),
  isOn: z.boolean(),
  name: z.string(),
  problem: z.string().nullable(),
});

export type Workflow = z.infer<typeof workflowSchema>;

export const workflowRunsSchema = z.object({ runs: z.array(runSchema) });

/** `kept` are the notes left as they are, because they changed after the run. */
export const undoneSchema = z.object({ kept: z.array(z.string()) });
