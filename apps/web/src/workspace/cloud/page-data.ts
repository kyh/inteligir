import { workspaceQueries } from "@repo/client/workspace-queries";
import type { FileCloud } from "./workspace-files.ts";
import { workspaceWrites } from "./workspace-writes.ts";
import type { CloudWire } from "./v1.ts";

export const pageData = (wire: CloudWire, cloud: FileCloud) => ({
  cloud,
  queries: workspaceQueries(wire),
  wire,
  writes: workspaceWrites({ cloud, wire }),
});
