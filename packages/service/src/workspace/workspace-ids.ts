import { randomBytes } from "node:crypto";

import { uuidV7 } from "@repo/contract/workspace/uuid-v7";

export const mintWorkspaceId = (now: number) => uuidV7(now, randomBytes(16));
