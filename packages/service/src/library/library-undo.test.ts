import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/library/derive-item";
import type { RoutineInput } from "@repo/contract/library/routines";
import { BULK_ITEMS_MAX } from "@repo/contract/library/library-wire";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { noteFixture, paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { agentTurn } from "@repo/db/agent-schema";
import { eq } from "drizzle-orm";

import { keepTurn, openThread } from "../agent/agent-threads.ts";
import { libraryAs, personalLibrary, seedItem } from "../test-support/library.fixture.ts";
import { sealTurnSet } from "./turn-sets.ts";
import { mintLibraryId } from "./library-ids.ts";

const NOTHING_LEFT = { kept: [], next: null, refused: [], reverted: [] };

const blocksOf: (lines: readonly string[]) => BodyBlock[] = (lines: readonly string[]) =>
  lines.map((text) => ({ block: paragraph(randomUUID(), text), section: "note" }));

const noteOf = (lines: readonly string[], title = "") => ({
  blocks: blocksOf(lines),
  parentId: null,
  id: mintLibraryId(Date.now()),
  savedAt: Date.now(),
  tags: [],
  title,
});

const routineNamed = (name: string) =>
  ({
    id: randomUUID(),
    instruction: "Sum up what I saved this week in a note.",
    name,
    opId: randomUUID(),
    timeZone: "UTC",
    when: { days: [1], kind: "daily", time: "09:00" },
  }) satisfies RoutineInput & { readonly opId: string };

const turnOf = (accountId: string, threadId: string, turn: number) => {
  const actor = { kind: "agent", threadId, turn } as const;

  return {
    end: async () => {
      await sealTurnSet(db, accountId, { threadId, turn }, Date.now());
    },
    library: libraryAs({ accountId, actor }),
    writer: { accountId, actor },
  };
};

const codeOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return error.code;
    }

    throw error;
  }

  throw new Error("the call landed what the test expected it to refuse");
};

dbSuite("Undo of the built-in agent's turns", () => {
  it("names the turns Undo can take back, the person's writes in none, and undoes an ended turn once", async () => {
    const { accountId, library } = await personalLibrary();
    await library.items.create(noteOf(["The person's."]));
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    const made = noteOf(["Before."]);
    await turn.library.items.create(made);
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
    assert.deepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), NOTHING_LEFT);
    await turn.end();
    assert.strictEqual(await codeOf(turn.library.items.create(noteOf(["Late."]))), "FORBIDDEN");
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [1] });
    assert.deepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [made.id],
    });
    const { fields } = await library.items.row({ id: made.id });
    assert.notStrictEqual(fields.deletedAt, null);
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
    assert.deepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), NOTHING_LEFT);
    assert.deepStrictEqual(await library.agent.undo({ threadId }), NOTHING_LEFT);
    assert.strictEqual(
      await codeOf(library.agent.undo({ before: 2, threadId, turn: 1 })),
      "BAD_REQUEST",
    );
  });

  it("refuses a landing after its turn settled though the turn wrote nothing before", async () => {
    const { accountId, library } = await personalLibrary();
    const threadId = randomUUID();
    await openThread(accountId, { id: threadId, now: Date.now(), title: "Late" });
    const at = { accountId, eveSessionNumber: 1, eveTurnId: "turn_late", threadId };
    await keepTurn(db, at, Date.now());
    await db
      .update(agentTurn)
      .set({ outcome: "done", settledAt: Date.now() })
      .where(eq(agentTurn.threadId, threadId));
    const turn = turnOf(accountId, threadId, 1);
    assert.strictEqual(await codeOf(turn.library.items.create(noteOf(["Late."]))), "FORBIDDEN");
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
  });

  it("names the thread to every device once emptying Deleted takes its turn's last change", async () => {
    const { accountId, library } = await personalLibrary();
    const made = noteOf(["The person's."]);
    await library.items.create(made);
    const threadId = randomUUID();
    await openThread(accountId, { id: threadId, now: Date.now(), title: "Tidy up" });
    const turn = turnOf(accountId, threadId, 1);
    await turn.library.items.delete({ ids: [made.id] });
    await turn.end();
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [1] });
    const { head } = await library.changes({});
    await library.items.purge({ ids: [made.id] });
    const { moved } = await library.changes({ after: head });
    assert.deepStrictEqual(moved?.threads, [threadId]);
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
  });

  it("takes back a conversation of more changes than one undo lands a lot at a time, whole turns each", async () => {
    const { accountId, library } = await personalLibrary();
    const perTurn = BULK_ITEMS_MAX / 2 + 1;
    const ids: string[] = [];

    for (let at = 0; at < 2 * perTurn; at += 1) {
      const seeded = await seedItem(accountId, {
        fields: noteFixture({ title: `Note ${String(at)}` }),
      });

      ids.push(seeded.id);
    }

    const [older, newer] = [ids.slice(0, perTurn), ids.slice(perTurn)];
    const threadId = randomUUID();

    for (const [at, lot] of [older, newer].entries()) {
      const turn = turnOf(accountId, threadId, at + 1);
      await turn.library.items.delete({ ids: lot });
      await turn.end();
    }

    assert.deepStrictEqual(await library.agent.undo({ threadId }), {
      ...NOTHING_LEFT,
      next: 2,
      reverted: newer.toSorted(),
    });
    assert.deepStrictEqual(await library.agent.undo({ before: 2, threadId }), {
      ...NOTHING_LEFT,
      reverted: older.toSorted(),
    });
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
  });

  it("takes back a turn of more changes than a lot holds a write at a time, in one call", async () => {
    const { accountId, library } = await personalLibrary();
    const ids: string[] = [];

    for (let at = 0; at < 2 * BULK_ITEMS_MAX + 1; at += 1) {
      const seeded = await seedItem(accountId, {
        fields: noteFixture({ title: `Note ${String(at)}` }),
      });

      ids.push(seeded.id);
    }

    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);

    for (let at = 0; at < ids.length; at += BULK_ITEMS_MAX) {
      await turn.library.items.delete({ ids: ids.slice(at, at + BULK_ITEMS_MAX) });
    }

    await turn.end();

    const sorted = ids.toSorted();
    assert.deepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: sorted,
    });

    const seqs = await Promise.all(
      [0, BULK_ITEMS_MAX - 1, BULK_ITEMS_MAX, 2 * BULK_ITEMS_MAX].map(async (at) => {
        const { seq } = await library.items.row({ id: sorted[at] ?? "" });

        return seq;
      }),
    );

    assert.strictEqual(new Set(seqs).size, 3);
    assert.deepStrictEqual(
      seqs,
      seqs.toSorted((a, b) => a - b),
    );
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
  });

  it("answers an undo another item's link holds back in words that say so", async () => {
    const { accountId, library } = await personalLibrary();
    const url = "https://pages.example/held";
    const { item } = await library.items.saveLink({ url });
    const turn = turnOf(accountId, randomUUID(), 1);
    await turn.library.items.delete({ ids: [item.id] });
    await turn.end();
    await library.items.saveLink({ url });
    await assert.rejects(library.agent.undo({ threadId: turn.writer.actor.threadId, turn: 1 }), {
      code: "CONFLICT",
      defined: true,
      message: "Another item in your library already holds this link.",
    });
  });
});

dbSuite("Undo of what the agent changes beyond items", () => {
  it("puts back a turn's saved views and filing rules, unless the person changed them since", async () => {
    const { accountId, library } = await personalLibrary();
    await library.agent.setRules({ rules: "Mine." });

    const { id: kept } = await library.views.save({
      view: { name: "Kept", scope: { kind: "inbox" } },
    });

    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);

    const { id: made } = await turn.library.views.save({
      view: { name: "Made", scope: { kind: "all" } },
    });

    await turn.library.views.remove({ id: kept });
    await turn.library.agent.setRules({ rules: "The agent's." });
    await turn.end();

    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [1] });
    await library.agent.undo({ threadId, turn: 1 });

    const { views } = await library.listing.scopes();
    assert.deepStrictEqual(
      views.map(({ id }) => id),
      [kept],
    );
    assert.notStrictEqual(made, kept);
    assert.deepStrictEqual(await library.agent.rules(), { rules: "Mine." });
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });

    const later = turnOf(accountId, threadId, 2);
    await later.library.agent.setRules({ rules: "Again." });
    await later.end();
    await library.agent.setRules({ rules: "Mine, since." });
    await library.agent.undo({ threadId, turn: 2 });
    assert.deepStrictEqual(await library.agent.rules(), { rules: "Mine, since." });
  });

  it("puts back a turn's routines, unless the person changed them since", async () => {
    const { accountId, library } = await personalLibrary();

    const kept = await library.routines.save(routineNamed("Kept"));
    const gone = await library.routines.save(routineNamed("Gone"));
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.library.routines.save(routineNamed("Made"));
    await turn.library.routines.save({ ...routineNamed("Renamed"), id: kept.id });
    await turn.library.routines.setPaused({ id: kept.id, opId: randomUUID(), paused: true });
    await turn.library.routines.remove({ id: gone.id, opId: randomUUID() });
    await turn.end();

    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [1] });
    await library.agent.undo({ threadId, turn: 1 });

    const { routines } = await library.routines.list();
    assert.deepStrictEqual(
      routines.map(({ id, name, paused }) => [id, name, paused]),
      [
        [kept.id, "Kept", false],
        [gone.id, "Gone", false],
      ],
    );
    assert.ok(routines.every(({ nextRunAt }) => nextRunAt !== null));

    const later = turnOf(accountId, threadId, 2);
    await later.library.routines.setPaused({ id: kept.id, opId: randomUUID(), paused: true });
    await later.end();
    await library.routines.save({ ...routineNamed("Mine, since"), id: kept.id });
    await library.agent.undo({ threadId, turn: 2 });

    const { routines: after } = await library.routines.list();
    assert.deepStrictEqual(
      after.filter(({ id }) => id === kept.id).map(({ name, paused }) => [name, paused]),
      [["Mine, since", true]],
    );
  });

  it("brings what a turn deleted forever back to Deleted, body and all", async () => {
    const { accountId, library } = await personalLibrary();
    const made = noteOf(["Keep me."], "Gone");
    await library.items.create(made);
    await library.items.delete({ ids: [made.id] });
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    assert.deepStrictEqual(await turn.library.items.purge({ ids: [made.id] }), {
      missing: [],
      purged: [made.id],
    });
    await turn.end();
    assert.strictEqual(await codeOf(library.items.row({ id: made.id })), "NOT_FOUND");

    assert.deepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [made.id],
    });

    const back = await library.items.read({ id: made.id });
    assert.notStrictEqual(back.fields.deletedAt, null);
    assert.match(back.view.markdown, /Keep me\./u);
    assert.deepStrictEqual(await library.agent.undoable({ threadId }), { turns: [] });
  });
});
