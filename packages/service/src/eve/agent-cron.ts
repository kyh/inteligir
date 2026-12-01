import { serveCron } from "../cron.ts";
import { env } from "../env.ts";
import { trimUsage } from "../agent/agent-limits.ts";
import { purgeRetiredThreads } from "../agent/agent-sessions.ts";
import { retryDeletedAccountSessions } from "../agent/deleted-account-sessions.ts";
import { settleStrandedTurns } from "./eve-agent.ts";
import type { AgentRuntime } from "../agent/runtime.ts";
import { deploymentAgentRuntime } from "../agent/runtime.ts";

export const runAgentCron = async (runtime: AgentRuntime | null, now = Date.now()) => ({
  sessions: await retryDeletedAccountSessions(runtime, now),
  threads: await purgeRetiredThreads(runtime, now),
  turns: await settleStrandedTurns(now),
  usage: { trimmed: await trimUsage(now) },
});

export const serveAgentCron = async (request: Request) =>
  await serveCron(
    request,
    env.CRON_SECRET,
    async () => await runAgentCron(deploymentAgentRuntime()),
  );
