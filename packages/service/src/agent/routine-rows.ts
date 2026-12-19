import { ROUTINE_RUNS_KEPT, routineRowSchema } from "@repo/contract/workspace/routines";
import { NotFoundError } from "@repo/contract/rpc/v1-errors";

import { answer, reading, writing } from "../workspace/workspace-access.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { runRoutine } from "./routine-runs.ts";
import {
  listRoutineRuns,
  listRoutines,
  removedSchema,
  removeRoutine,
  routineOf,
  saveRoutine,
  setRoutinePaused,
} from "./routines.ts";
import { deploymentAgentRuntime } from "./runtime.ts";

export const routineRows = {
  list: reading.routines.list.handler(
    async ({ context }) => await listRoutines(context.workspace.accountId),
  ),
  remove: writing.routines.remove.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: removedSchema, opId: input.opId },
        async (scope) => await removeRoutine(scope, input.id),
      ),
    ),
  ),
  run: writing.routines.run.handler(async ({ context, input }) => {
    const routine = await routineOf(context.workspace.accountId, input.id);

    if (routine === null) {
      throw new NotFoundError();
    }

    return await runRoutine(deploymentAgentRuntime(), routine, {
      at: Date.now(),
      opId: input.opId,
      trigger: "manual",
    });
  }),
  runs: reading.routines.runs.handler(
    async ({ context, input }) =>
      await listRoutineRuns(context.workspace.accountId, input.id, ROUTINE_RUNS_KEPT),
  ),
  save: writing.routines.save.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: routineRowSchema, opId: input.opId },
        async (scope) => {
          const { opId, ...routine } = input;

          return await saveRoutine(scope, { ...routine, id: routine.id ?? opId });
        },
      ),
    ),
  ),
  setPaused: writing.routines.setPaused.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: routineRowSchema, opId: input.opId },
        async (scope) => await setRoutinePaused(scope, input.id, input.paused),
      ),
    ),
  ),
};
