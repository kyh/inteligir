import { randomUUID } from "node:crypto";

import { deferred } from "@repo/contract/deferred";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import type { Tx } from "@repo/db/drizzle-client";
import { fileBody, workspaceState } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq, sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { z } from "zod";

import { workspaceAs, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { writeBody } from "./write-body.ts";

const PERSON = { kind: "person" } as const;

const line = (text: string, section: "note" | "article" = "note") =>
  ({
    block: paragraph(randomUUID(), text),
    section,
  }) satisfies BodyBlock;

const noteOf = (blocks: readonly BodyBlock[]) => ({
  blocks: [...blocks],
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title: "",
});

const agentOf = (accountId: string) =>
  workspaceAs({ accountId, actor: { kind: "agent", threadId: randomUUID(), turn: 1 } });

type Workspace = ReturnType<typeof workspaceAs>;

const textsOf = async (workspace: Workspace, id: string) => {
  const { blocks } = await workspace.files.get({ id });

  return blocks.map(({ block }) =>
    "children" in block
      ? block.children.map((child) => ("text" in child ? child.text : "")).join("")
      : "",
  );
};

const refusalOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return { code: error.code, data: error.data };
    }

    throw error;
  }

  throw new Error("the call wrote what the test expected it to refuse");
};

const backendsSchema = z.array(z.object({ pid: z.number() }));

const backendOf = async (tx: Tx) => {
  const [backend] = backendsSchema.parse(
    await tx.execute(sql`select pg_backend_pid() as pid`, "objects"),
  );

  if (backend === undefined) {
    throw new Error("the transaction has no backend");
  }

  return backend.pid;
};

const waitersOn = async (holder: number) =>
  backendsSchema.parse(
    await db.execute(
      sql`select pid from pg_stat_activity where ${holder}::int = any(pg_blocking_pids(pid))`,
      "objects",
    ),
  ).length;

const lockWaiters = async () =>
  backendsSchema.parse(
    await db.execute(
      sql`select pid from pg_stat_activity
        where wait_event_type = 'Lock' and datname = current_database()`,
      "objects",
    ),
  ).length;

const holdSave = (accountId: string, fileId: string) => {
  const holder = deferred<number>();
  const letGo = deferred<{ baseVersion: number; blocks: readonly BodyBlock[] }>();

  const held = writeWorkspace(
    { accountId, actor: PERSON },
    { answer: z.null(), opId: undefined },
    async (scope) => {
      holder.resolve(await backendOf(scope.tx));
      await writeBody(scope, { ...(await letGo.promise), fileId });

      return null;
    },
  );

  return {
    held,
    holder: holder.promise,
    saving: (baseVersion: number, blocks: readonly BodyBlock[]) => {
      letGo.resolve({ baseVersion, blocks });
    },
  };
};

const holdVersion = (accountId: string, fileId: string) => {
  const holder = deferred<number>();
  const letGo = deferred();

  const held = db.transaction(async (tx) => {
    await tx
      .select({ accountId: workspaceState.accountId })
      .from(workspaceState)
      .where(eq(workspaceState.accountId, accountId))
      .for("update");
    holder.resolve(await backendOf(tx));
    await letGo.promise;
    await tx
      .update(fileBody)
      .set({ version: sql`${fileBody.version} + 1` })
      .where(and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, fileId)));
  });

  return {
    held,
    holder: holder.promise,
    letGo: () => {
      letGo.resolve();
    },
  };
};

dbSuite("an edit of a note by passages", () => {
  it("replaces a passage in place, every other block kept with its id, and answers the file's sequence", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const [alpha, bravo, charlie] = [
      line("Alpha one."),
      line("Bravo two."),
      line("Charlie three."),
    ];

    const made = noteOf([alpha, bravo, charlie]);
    await workspace.files.create(made);
    const agent = agentOf(accountId);

    const { seq } = await agent.files.edit({
      edits: [{ newText: "Bravo, edited.", oldText: "Bravo two." }],
      id: made.id,
    });

    const edited = await workspace.files.get({ id: made.id });
    assert.partialDeepStrictEqual(edited, { bodyVersion: 2, seq });
    assert.deepStrictEqual(
      edited.blocks.map(({ block }) => block.id),
      [alpha, bravo, charlie].map(({ block }) => block.id),
    );
    assert.deepStrictEqual(await textsOf(workspace, made.id), [
      "Alpha one.",
      "Bravo, edited.",
      "Charlie three.",
    ]);

    await agent.files.edit({ edits: [{ newText: "Delta.", oldText: "" }], id: made.id });
    assert.deepStrictEqual(await textsOf(workspace, made.id), [
      "Alpha one.",
      "Bravo, edited.",
      "Charlie three.",
      "Delta.",
    ]);
  });

  it("refuses old text that stands nowhere, more than once or in the article, writing nothing", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("Same."), line("Same."), line("Article words.", "article")]);
    await workspace.files.create(made);
    const agent = agentOf(accountId);

    const edit = async (oldText: string) =>
      await refusalOf(agent.files.edit({ edits: [{ newText: "New.", oldText }], id: made.id }));

    assert.deepStrictEqual(await edit("Nowhere."), {
      code: "UNPROCESSABLE_CONTENT",
      data: { edit: 0, kind: "missing" },
    });
    assert.deepStrictEqual(await edit("Same."), {
      code: "UNPROCESSABLE_CONTENT",
      data: { count: 2, edit: 0, kind: "ambiguous" },
    });
    assert.deepStrictEqual(await edit("Article words."), {
      code: "UNPROCESSABLE_CONTENT",
      data: { edit: 0, kind: "section" },
    });
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), { bodyVersion: 1 });
  });

  it("refuses an edit of a note in Deleted, or of one never made, as not found", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("Soon deleted.")]);
    await workspace.files.create(made);
    await workspace.files.delete({ ids: [made.id] });
    const agent = agentOf(accountId);
    const edits = [{ newText: "Late.", oldText: "Soon deleted." }];

    assert.partialDeepStrictEqual(await refusalOf(agent.files.edit({ edits, id: made.id })), {
      code: "NOT_FOUND",
    });
    assert.partialDeepStrictEqual(
      await refusalOf(agent.files.edit({ edits, id: mintWorkspaceId(Date.now()) })),
      { code: "NOT_FOUND" },
    );
  });

  it("answers an edit sent again under its op id from what it landed", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("Before.")]);
    await workspace.files.create(made);
    const agent = agentOf(accountId);

    const call = {
      edits: [{ newText: "After.", oldText: "Before." }],
      id: made.id,
      opId: randomUUID(),
    };

    const written = await agent.files.edit(call);
    assert.deepStrictEqual(await agent.files.edit(call), written);
    assert.deepStrictEqual(await textsOf(workspace, made.id), ["After."]);
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), { bodyVersion: 2 });
  });

  it("makes an edit again over a save that landed while it was made, keeping both", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("Alpha."), line("Bravo.")]);
    await workspace.files.create(made);
    const save = holdSave(accountId, made.id);
    const holder = await save.holder;

    const edit = agentOf(accountId).files.edit({
      edits: [{ newText: "Alpha, edited.", oldText: "Alpha." }],
      id: made.id,
    });

    await waitFor(async () => {
      assert.strictEqual(await waitersOn(holder), 1);
    });
    save.saving(1, [...made.blocks, line("Charlie, typed meanwhile.")]);
    await save.held;

    const { seq } = await edit;
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), {
      bodyVersion: 3,
      seq,
    });
    assert.deepStrictEqual(await textsOf(workspace, made.id), [
      "Alpha, edited.",
      "Bravo.",
      "Charlie, typed meanwhile.",
    ]);
  });

  it("refuses an edit as busy when the body moves under each of its tries", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("Alpha.")]);
    await workspace.files.create(made);
    const first = holdVersion(accountId, made.id);
    const firstHolder = await first.holder;

    const edit = refusalOf(
      agentOf(accountId).files.edit({
        edits: [{ newText: "Alpha, edited.", oldText: "Alpha." }],
        id: made.id,
      }),
    );

    await waitFor(async () => {
      assert.strictEqual(await waitersOn(firstHolder), 1);
    });
    const second = holdVersion(accountId, made.id);
    await waitFor(async () => {
      assert.strictEqual(await lockWaiters(), 2);
    });
    first.letGo();
    const secondHolder = await second.holder;
    await waitFor(async () => {
      assert.strictEqual(await waitersOn(secondHolder), 1);
    });
    second.letGo();

    assert.partialDeepStrictEqual(await edit, { code: "TOO_MANY_REQUESTS" });
    await Promise.all([first.held, second.held]);
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: made.blocks,
      bodyVersion: 3,
    });
  });
});
