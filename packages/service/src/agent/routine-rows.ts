import { ROUTINE_RUNS_KEPT, routineRowSchema } from "@repo/contract/library/routines";
import { NotFoundError } from "@repo/contract/rpc/v1-errors";

import { answer, reading, writing } from "../library/library-access.ts";
import { writeLibrary } from "../library/library-store.ts";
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
    async ({ context }) => await listRoutines(context.library.accountId),
  ),
  remove: writing.routines.remove.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: removedSchema, opId: input.opId },
        async (scope) => await removeRoutine(scope, input.id),
      ),
    ),
  ),
  run: writing.routines.run.handler(async ({ context, input }) => {
    const routine = await routineOf(context.library.accountId, input.id);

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
      await listRoutineRuns(context.library.accountId, input.id, ROUTINE_RUNS_KEPT),
  ),
  save: writing.routines.save.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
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
      await writeLibrary(
        context.library,
        { answer: routineRowSchema, opId: input.opId },
        async (scope) => await setRoutinePaused(scope, input.id, input.paused),
      ),
    ),
  ),
};
