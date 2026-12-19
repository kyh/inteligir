import { agentTurn } from "@repo/db/agent-schema";
import type { DbExecutor, Tx } from "@repo/db/drizzle-client";
import { changeSet } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull } from "drizzle-orm";

import { mintWorkspaceId } from "./workspace-ids.ts";
import type { TurnActor } from "./workspace-principal.ts";
import { refuse } from "./workspace-refusal.ts";

type TurnKey = Pick<TurnActor, "threadId" | "turn">;

const turnIs = (accountId: string, turn: TurnKey) =>
  and(
    eq(changeSet.accountId, accountId),
    eq(changeSet.threadId, turn.threadId),
    eq(changeSet.turn, turn.turn),
  );

export const joinTurnSet = async (tx: Tx, accountId: string, turn: TurnKey, now: number) => {
  const [held] = await tx
    .select({ id: changeSet.id, sealedAt: changeSet.sealedAt })
    .from(changeSet)
    .where(turnIs(accountId, turn));

  if (held === undefined) {
    const [settled] = await tx
      .select({ number: agentTurn.number })
      .from(agentTurn)
      .where(
        and(
          eq(agentTurn.accountId, accountId),
          eq(agentTurn.threadId, turn.threadId),
          eq(agentTurn.number, turn.turn),
          isNotNull(agentTurn.settledAt),
        ),
      );

    if (settled !== undefined) {
      return refuse({ kind: "turn-ended" });
    }

    const id = mintWorkspaceId(now);
    await tx.insert(changeSet).values({ accountId, id, threadId: turn.threadId, turn: turn.turn });

    return id;
  }

  return held.sealedAt === null ? held.id : refuse({ kind: "turn-ended" });
};

export const sealTurnSet = async (
  db: DbExecutor,
  accountId: string,
  turn: TurnKey,
  now: number,
) => {
  await db
    .update(changeSet)
    .set({ sealedAt: now })
    .where(and(turnIs(accountId, turn), isNull(changeSet.sealedAt)));
};
