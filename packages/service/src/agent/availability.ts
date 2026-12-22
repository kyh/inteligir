import { AGENT_UNAVAILABLE_TEXT, AgentUnavailableError } from "@repo/contract/rpc/v1-errors";
import type { AgentUnavailable } from "@repo/contract/rpc/v1-errors";

import { env, isOnVercel } from "../env.ts";

export const agentMockModelOn = () => env.AGENT_MOCK_MODEL && !isOnVercel();

export const gatewayReachable = () => env.AI_GATEWAY_API_KEY !== undefined || isOnVercel();

export const agentAvailable = () => agentMockModelOn() || gatewayReachable();

export const agentUnavailable = (data: AgentUnavailable) =>
  new AgentUnavailableError({ data, message: AGENT_UNAVAILABLE_TEXT[data.reason] });
