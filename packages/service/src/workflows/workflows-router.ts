import { os, requireSession } from "../orpc.ts";
import { lookHourly } from "../plugins/bring-in.ts";
import { RefusalError } from "../vault/refusal-error.ts";
import { sayRefusals } from "../vault/say-refusals.ts";
import { MONTHLY_LIMIT, spentThisMonth } from "./model-spending.ts";
import { undoRun } from "./undo-run.ts";
import { tryWorkflow } from "./workflow-runs.ts";
import {
  createWorkflow,
  deleteWorkflow,
  listRuns,
  listWorkflows,
  readWorkflow,
  saveWorkflow,
  turnWorkflow,
} from "./workflow-store.ts";

const workflows = os.workflows.use(requireSession).use(sayRefusals);

const DONE = { done: true } as const;

export const workflowsRouter = {
  create: workflows.create.handler(async ({ context, input }) => {
    const { id: userId } = context.session.user;
    const id = await createWorkflow(userId, input);
    // WARNING: a run that didn't start is started by the schedule, which looks after these people alone.
    await lookHourly(userId);

    return { id };
  }),
  delete: workflows.delete.handler(async ({ context, input }) => {
    await deleteWorkflow(context.session.user.id, input.id);

    return DONE;
  }),
  list: workflows.list.handler(async ({ context }) => {
    const { id } = context.session.user;

    return {
      spending: { limit: MONTHLY_LIMIT, spent: await spentThisMonth(id) },
      workflows: await listWorkflows(id),
    };
  }),
  read: workflows.read.handler(
    async ({ context, input }) => await readWorkflow(context.session.user.id, input.id),
  ),
  runs: workflows.runs.handler(async ({ context, input }) => ({
    runs: await listRuns(context.session.user.id, input.id),
  })),
  save: workflows.save.handler(async ({ context, input }) => {
    await saveWorkflow(context.session.user.id, input);

    return DONE;
  }),
  try: workflows.try.handler(async ({ context, input }) => {
    const { id } = context.session.user;
    const workflow = await readWorkflow(id, input.id);

    if (!(await tryWorkflow(id, workflow))) {
      throw new RefusalError("Nothing of this kind came in yet, so there is nothing to try it on.");
    }

    return DONE;
  }),
  turn: workflows.turn.handler(async ({ context, input }) => {
    await turnWorkflow(context.session.user.id, input.id, input.on);

    return DONE;
  }),
  undo: workflows.undo.handler(async ({ context, input }) => ({
    kept: await undoRun(context.session.user.id, input.id),
  })),
};
