import { agentReadRows, agentWriteRows } from "../agent/agent-rows.ts";
import { routineRows } from "../agent/routine-rows.ts";
import { workspaceReadRows } from "./workspace-read-rows.ts";
import { workspaceWriteRows } from "./workspace-write-rows.ts";

export const workspaceRouter = {
  ...workspaceReadRows,
  ...workspaceWriteRows,
  agent: {
    ...workspaceReadRows.agent,
    ...workspaceWriteRows.agent,
    ...agentReadRows,
    ...agentWriteRows,
  },
  aiReading: { ...workspaceReadRows.aiReading, ...workspaceWriteRows.aiReading },
  automations: { ...workspaceReadRows.automations, ...workspaceWriteRows.automations },
  imports: { ...workspaceReadRows.imports, ...workspaceWriteRows.imports },
  files: { ...workspaceReadRows.files, ...workspaceWriteRows.files },
  properties: { ...workspaceReadRows.properties, ...workspaceWriteRows.properties },
  views: { ...workspaceReadRows.views, ...workspaceWriteRows.views },
  routines: routineRows,
};
