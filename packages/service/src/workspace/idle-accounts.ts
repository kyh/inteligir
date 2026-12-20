import type { Tx } from "@repo/db/drizzle-client";
import { workspaceState } from "@repo/db/workspace-schema";
import { inArray } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";

export const idleAccounts = (tx: Tx, holding: SQLWrapper) =>
  tx
    .select({ accountId: workspaceState.accountId })
    .from(workspaceState)
    .where(inArray(workspaceState.accountId, holding))
    .for("update", { skipLocked: true });
