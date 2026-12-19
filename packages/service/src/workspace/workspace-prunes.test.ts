import { randomUUID } from "node:crypto";

import { deferred } from "@repo/contract/deferred";
import { noteFixture } from "@repo/contract/test-support/workspace-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { changeSet, changeSetBlob, blob, opAnswer } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";
import { z } from "zod";

import { openThread } from "../agent/agent-threads.ts";
import {
  workspaceAs,
  makeAccount,
  personalWorkspace,
  seedBlob,
  seedItem,
} from "../test-support/workspace.fixture.ts";
import { sealTurnSet } from "./turn-sets.ts";
import { pruneChangeSets, pruneOpAnswers } from "./workspace-prunes.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { landItem } from "./workspace-landing.ts";
import { readItem } from "./workspace-rows.ts";
import { withAccountLock, writeWorkspace } from "./workspace-store.ts";

const DAY_MS = 24 * 60 * 60_000;
const SHA = "c".repeat(64);

const turnsOf = async (accountId: string) =>
  await db
    .select({ sealed: changeSet.sealedAt, turn: changeSet.turn })
    .from(changeSet)
    .where(eq(changeSet.accountId, accountId))
    .orderBy(asc(changeSet.turn));

const touchedAt = async (accountId: string) => {
  const [row] = await db
    .select({ touchedAt: blob.touchedAt })
    .from(blob)
    .where(and(eq(blob.accountId, accountId), eq(blob.sha256, SHA)));

  return row?.touchedAt;
};

const noteOf = (text: string) => ({
  blocks: [],
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title: text,
});

const coverTakenBy = async (accountId: string, threadId: string, turn: number) => {
  const actor = { kind: "agent", threadId, turn } as const;
  const held = await seedItem(accountId, { fields: noteFixture({ coverSha: SHA }) });

  const landed = await writeWorkspace(
    { accountId, actor },
    { answer: z.object({}), opId: undefined },
    async (scope) => {
      const before = await readItem(scope.tx, accountId, held.id);

      if (before === null) {
        throw new Error("the seeded item is gone");
      }

      await landItem(scope, {
        before,
        body: null,
        fields: { ...before.fields, coverSha: null },
        itemId: held.id,
      });

      return {};
    },
  );

  assert.strictEqual(landed.ok, true);
  await sealTurnSet(db, accountId, { threadId, turn }, Date.now());
};

const prune = async (now: number) =>
  await db.transaction(async (tx) => await pruneChangeSets(tx, now));

dbSuite("housekeeping's prunes", () => {
  it("lets a set go seven days after its turn ended, and an ended set with nothing left at once, touching the files it held", async () => {
    const accountId = await makeAccount();
    await seedBlob(accountId, SHA);
    const threadId = randomUUID();
    await coverTakenBy(accountId, threadId, 1);

    const taken = await db
      .select()
      .from(changeSetBlob)
      .where(eq(changeSetBlob.accountId, accountId));

    assert.strictEqual(taken.length, 1);
    const undone = workspaceAs({ accountId, actor: { kind: "agent", threadId, turn: 2 } });
    await undone.items.create(noteOf("Undone."));
    await sealTurnSet(db, accountId, { threadId, turn: 2 }, Date.now());

    const person = workspaceAs({
      accountId,
      actor: { door: "page", kind: "session", sessionId: randomUUID() },
    });

    await person.agent.undo({ threadId, turn: 2 });
    await workspaceAs({ accountId, actor: { kind: "agent", threadId, turn: 3 } }).items.create(
      noteOf("Open."),
    );

    const now = Date.now();
    assert.ok((await prune(now)) >= 1);
    const kept = await turnsOf(accountId);
    assert.strictEqual(kept.length, 2);
    assert.partialDeepStrictEqual(kept, [{ turn: 1 }, { sealed: null, turn: 3 }]);

    const later = now + 8 * DAY_MS;
    await prune(later);
    assert.deepStrictEqual(await turnsOf(accountId), [{ sealed: null, turn: 3 }]);
    assert.strictEqual(await touchedAt(accountId), later);
  });

  it("names a thread to every device once its turn's set goes past Undo's reach", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await seedBlob(accountId, SHA);
    const threadId = randomUUID();
    await openThread(accountId, { id: threadId, now: Date.now(), title: "Tidy up" });
    await coverTakenBy(accountId, threadId, 1);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });

    const { head } = await workspace.changes({});
    await prune(Date.now() + 8 * DAY_MS);
    const { moved } = await workspace.changes({ after: head });
    assert.deepStrictEqual(moved?.threads, [threadId]);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("passes over an account a write holds, and takes it on its next run", async () => {
    const accountId = await makeAccount();
    await seedBlob(accountId, SHA);
    await coverTakenBy(accountId, randomUUID(), 1);
    const later = Date.now() + 8 * DAY_MS;
    const holding = deferred();
    const held = deferred();

    const holder = withAccountLock(accountId, async () => {
      held.resolve();
      await holding.promise;
    });

    try {
      await held.promise;
      await prune(later);
      const turns = await turnsOf(accountId);
      assert.strictEqual(turns.length, 1);
    } finally {
      holding.resolve();
      await holder;
    }

    await prune(later);
    assert.deepStrictEqual(await turnsOf(accountId), []);
  });

  it("lets an op's answer go thirty days on, past any resend", async () => {
    const accountId = await makeAccount();
    const now = Date.now();
    await withAccountLock(accountId, async (tx) => {
      await tx.insert(opAnswer).values([
        { accountId, answer: {}, at: now - 31 * DAY_MS, opId: "old" },
        { accountId, answer: {}, at: now - 29 * DAY_MS, opId: "recent" },
      ]);
    });
    assert.ok((await db.transaction(async (tx) => await pruneOpAnswers(tx, now))) >= 1);

    const left = await db
      .select({ opId: opAnswer.opId })
      .from(opAnswer)
      .where(eq(opAnswer.accountId, accountId));

    assert.deepStrictEqual(left, [{ opId: "recent" }]);
  });
});
