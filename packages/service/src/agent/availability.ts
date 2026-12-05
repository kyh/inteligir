import { AGENT_UNAVAILABLE_TEXT, AgentUnavailableError } from "@repo/contract/rpc/v1-errors";
import type { AgentUnavailable } from "@repo/contract/rpc/v1-errors";

import { env } from "../env.ts";

export const agentMockModelOn = () => env.AGENT_MOCK_MODEL && process.env.VERCEL !== "1";

export const gatewayReachable = () =>
  env.AI_GATEWAY_API_KEY !== undefined || process.env.VERCEL === "1";

export const agentAvailable = () => agentMockModelOn() || gatewayReachable();

export const agentUnavailable = (data: AgentUnavailable) =>
  new AgentUnavailableError({ data, message: AGENT_UNAVAILABLE_TEXT[data.reason] });
