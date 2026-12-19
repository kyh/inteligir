import type { DbExecutor } from "@repo/db/drizzle-client";
import { blob, fileBody } from "@repo/db/workspace-schema";
import { eq, sql } from "drizzle-orm";

import { env } from "../env.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal } from "./workspace-refusal.ts";
import type { WriteScope } from "./workspace-store.ts";

const bytesUsed = async (tx: DbExecutor, accountId: string) => {
  const [files, bodies] = await Promise.all([
    tx
      .select({ bytes: sql`coalesce(sum(${blob.bytes}), 0)`.mapWith(Number) })
      .from(blob)
      .where(eq(blob.accountId, accountId)),
    tx
      .select({ bytes: sql`coalesce(sum(${fileBody.bytes}), 0)`.mapWith(Number) })
      .from(fileBody)
      .where(eq(fileBody.accountId, accountId)),
  ]);

  return (files[0]?.bytes ?? 0) + (bodies[0]?.bytes ?? 0);
};

export const roomRefusalFor = async (tx: DbExecutor, accountId: string, growth: number) => {
  if (growth <= 0) {
    return null;
  }

  const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
  const used = await bytesUsed(tx, accountId);

  return (
    used + growth > bytesCap ? { bytesCap, bytesUsed: used, kind: "quota" } : null
  ) satisfies Extract<WorkspaceRefusal, { kind: "quota" }> | null;
};

export const holdRoomFor = async ({ accountId, tx }: WriteScope, growth: number) => {
  const refusal = await roomRefusalFor(tx, accountId, growth);

  if (refusal !== null) {
    refuse(refusal);
  }
};
