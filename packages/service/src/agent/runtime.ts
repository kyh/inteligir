import { startBackground } from "../background.ts";
import { agentAvailable } from "./availability.ts";
import type { AgentPlatform } from "./platform.ts";
import { deploymentAgentPlatform } from "./platform.ts";

export interface AgentRuntime {
  readonly background: (task: () => Promise<void>, label: string) => void;
  readonly platform: AgentPlatform;
}

export const deploymentAgentRuntime = () =>
  (agentAvailable()
    ? { background: startBackground, platform: deploymentAgentPlatform() }
    : null) satisfies AgentRuntime | null;
