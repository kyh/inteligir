import { answer, reading, writing } from "../library/library-access.ts";
import { writeLibrary } from "../library/library-store.ts";
import { readFilingRules, rulesSchema, writeFilingRules } from "./agent-preference.ts";
import {
  agentStatus,
  cancelAgentTurn,
  deleteAgentThread,
  sendToAgent,
  setAgentEnabled,
} from "./agent-sessions.ts";
import { listThreads } from "./agent-threads.ts";
import { modelKeyAnswerSchema, heldKeyHint, writeModelKey } from "./model-key.ts";
import { followThread } from "./relay.ts";
import { deploymentAgentRuntime } from "./runtime.ts";

export const agentReadRows = {
  events: reading.agent.events.handler(
    async ({ context, input, lastEventId, signal }) =>
      await followThread(deploymentAgentRuntime(), context.library.accountId, input.threadId, {
        lastEventId,
        signal,
      }),
  ),
  list: reading.agent.list.handler(
    async ({ context, input }) => await listThreads(context.library.accountId, input),
  ),
  modelKey: reading.agent.modelKey.handler(
    async ({ context }) => await heldKeyHint(context.library.accountId),
  ),
  rules: reading.agent.rules.handler(async ({ context }) => ({
    rules: await readFilingRules(context.library.accountId),
  })),
  status: reading.agent.status.handler(
    async ({ context }) => await agentStatus(context.library.accountId, Date.now()),
  ),
};

export const agentWriteRows = {
  cancel: writing.agent.cancel.handler(
    async ({ context, input }) =>
      await cancelAgentTurn(deploymentAgentRuntime(), context.library.accountId, input.threadId),
  ),
  delete: writing.agent.delete.handler(
    async ({ context, input }) =>
      await deleteAgentThread(deploymentAgentRuntime(), context.library.accountId, input.threadId),
  ),
  send: writing.agent.send.handler(
    async ({ context, input }) =>
      await sendToAgent(deploymentAgentRuntime(), context.library.accountId, input),
  ),
  setEnabled: writing.agent.setEnabled.handler(
    async ({ context, input }) =>
      await setAgentEnabled(deploymentAgentRuntime(), context.library, input),
  ),
  setModelKey: writing.agent.setModelKey.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: modelKeyAnswerSchema, opId: input.opId },
        async (scope) => await writeModelKey(scope, input.key),
      ),
    ),
  ),
  setRules: writing.agent.setRules.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: rulesSchema, opId: input.opId },
        async (scope) => await writeFilingRules(scope, input.rules),
      ),
    ),
  ),
};
