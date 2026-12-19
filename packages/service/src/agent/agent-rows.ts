import { answer, reading, writing } from "../workspace/workspace-access.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { readFilingRules, rulesSchema, writeFilingRules } from "./agent-preference.ts";
import {
  agentStatus,
  cancelAgentTurn,
  deleteAgentThread,
  sendToAgent,
  setAgentEnabled,
} from "./agent-sessions.ts";
import { listThreads } from "./agent-threads.ts";
import { followThread } from "./relay.ts";
import { deploymentAgentRuntime } from "./runtime.ts";

export const agentReadRows = {
  events: reading.agent.events.handler(
    async ({ context, input, lastEventId, signal }) =>
      await followThread(deploymentAgentRuntime(), context.workspace.accountId, input.threadId, {
        lastEventId,
        signal,
      }),
  ),
  list: reading.agent.list.handler(
    async ({ context, input }) => await listThreads(context.workspace.accountId, input),
  ),
  rules: reading.agent.rules.handler(async ({ context }) => ({
    rules: await readFilingRules(context.workspace.accountId),
  })),
  status: reading.agent.status.handler(
    async ({ context }) => await agentStatus(context.workspace.accountId, Date.now()),
  ),
};

export const agentWriteRows = {
  cancel: writing.agent.cancel.handler(
    async ({ context, input }) =>
      await cancelAgentTurn(deploymentAgentRuntime(), context.workspace.accountId, input.threadId),
  ),
  delete: writing.agent.delete.handler(
    async ({ context, input }) =>
      await deleteAgentThread(
        deploymentAgentRuntime(),
        context.workspace.accountId,
        input.threadId,
      ),
  ),
  send: writing.agent.send.handler(
    async ({ context, input }) =>
      await sendToAgent(deploymentAgentRuntime(), context.workspace.accountId, input),
  ),
  setEnabled: writing.agent.setEnabled.handler(
    async ({ context, input }) =>
      await setAgentEnabled(deploymentAgentRuntime(), context.workspace, input),
  ),
  setRules: writing.agent.setRules.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: rulesSchema, opId: input.opId },
        async (scope) => await writeFilingRules(scope, input.rules),
      ),
    ),
  ),
};
