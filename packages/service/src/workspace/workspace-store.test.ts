import { randomUUID } from "node:crypto";

import { deferred } from "@repo/contract/deferred";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { noteFixture } from "@repo/contract/test-support/workspace-files.test-utils";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import type { Tx } from "@repo/db/drizzle-client";
import * as workspaceSchema from "@repo/db/workspace-schema";
import {
  changeSet,
  changeSetBody,
  changeSetPurge,
  changeSetState,
  changeSetBlob,
  changeSetFile,
  blob,
  file,
  fileBlob,
  fileVersion,
  publication,
  fileMeaning,
  job,
  workspaceState,
  MEANING_DIMENSIONS,
  opAnswer,
  purgedFile,
} from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, count, eq, getColumns, getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import assert from "node:assert/strict";
import { it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { z } from "zod";

import { makeAccount, seedFile } from "../test-support/workspace.fixture.ts";
import { refuse } from "./workspace-refusal.ts";
import { fileRowOf } from "./workspace-rows.ts";
import { withAccountLock, writeWorkspace } from "./workspace-store.ts";
import type { WriteScope } from "./workspace-store.ts";

const NO_OP = undefined;
const PERSON = { kind: "person" } as const;

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? null;
};

const addFolder = async (scope: WriteScope, name: string) => {
  const id = randomUUID();
  const fields = { ...noteFixture({ title: name }), kind: "folder" as const };
  await scope.tx.insert(file).values(
    fileRowOf(scope.accountId, {
      card: { outline: [], preview: "", title: name, words: 0 },
      fields,
      id,
      seq: await scope.seq(),
      updatedAt: fields.savedAt,
      urlKey: null,
    }),
  );

  return id;
};

const foldersOf = async (accountId: string) =>
  await db
    .select({ name: file.title, seq: file.seq })
    .from(file)
    .where(and(eq(file.accountId, accountId), eq(file.kind, "folder")))
    .orderBy(asc(file.title));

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

dbSuite("a workspace write", () => {
  for (const [_first, later] of [
    ["a workspace's first", false],
    ["a workspace's later", true],
  ] as const) {
    it(`lands a second write after ${_first}, and another account's at once`, async () => {
      const mine = await makeAccount();
      const theirs = await makeAccount();
      const written: string[] = [];

      const stamp = (name: string) => async (scope: WriteScope) => {
        written.push(name);

        return await scope.seq();
      };

      if (later) {
        await writeWorkspace(
          { accountId: mine, actor: PERSON },
          { answer: z.number(), opId: NO_OP },
          stamp("before"),
        );
      }

      const head = later ? 1 : 0;
      const holding = deferred();
      const holder = deferred<number>();

      try {
        const first = writeWorkspace(
          { accountId: mine, actor: PERSON },
          { answer: z.number(), opId: NO_OP },
          async (scope) => {
            holder.resolve(await backendOf(scope.tx));
            await holding.promise;

            return await stamp("first")(scope);
          },
        );

        const holderPid = await holder.promise;

        const second = writeWorkspace(
          { accountId: mine, actor: PERSON },
          { answer: z.number(), opId: NO_OP },
          stamp("second"),
        );

        await waitFor(async () => {
          assert.strictEqual(await waitersOn(holderPid), 1);
        });

        const other = await writeWorkspace(
          { accountId: theirs, actor: PERSON },
          { answer: z.number(), opId: NO_OP },
          stamp("other"),
        );

        assert.deepStrictEqual(other, { ok: true, value: 1 });

        holding.resolve();
        assert.deepStrictEqual(await first, { ok: true, value: head + 1 });
        assert.deepStrictEqual(await second, { ok: true, value: head + 2 });
        assert.deepStrictEqual(
          written.filter((name) => name !== "before"),
          ["other", "first", "second"],
        );
      } finally {
        holding.resolve();
      }
    });
  }

  it("refuses a write as busy once another holds the account's lock past its wait", async () => {
    const accountId = await makeAccount();
    const holding = deferred();
    const held = deferred();

    const holder = withAccountLock(accountId, async () => {
      held.resolve();
      await holding.promise;
    });

    try {
      await held.promise;
      let ran = false;

      const waited = await writeWorkspace(
        { accountId, actor: PERSON },
        { answer: z.number(), opId: NO_OP },
        async (scope) => {
          ran = true;

          return await scope.seq();
        },
      );

      assert.deepStrictEqual(waited, { ok: false, refusal: { kind: "busy" } });
      assert.strictEqual(ran, false);
    } finally {
      holding.resolve();
      await holder;
    }

    assert.strictEqual(await headOf(accountId), 0);
  });

  it("answers a resend by its op id with what landed, and writes nothing", async () => {
    const accountId = await makeAccount();
    const opId = randomUUID();
    const made = z.object({ id: z.string(), seq: z.number() });

    const makeFolder = async (writer: string) =>
      await writeWorkspace(
        { accountId: writer, actor: PERSON },
        { answer: made, opId },
        async (scope) => ({
          id: await addFolder(scope, "Projects"),
          seq: await scope.seq(),
        }),
      );

    const first = await makeFolder(accountId);
    assert.partialDeepStrictEqual(first, { ok: true, value: { seq: 1 } });
    assert.deepStrictEqual(await makeFolder(accountId), first);
    assert.strictEqual(await headOf(accountId), 1);
    const folders = await foldersOf(accountId);
    assert.strictEqual(folders.length, 1);

    const other = await makeAccount();
    const theirs = await makeFolder(other);
    assert.partialDeepStrictEqual(theirs, { ok: true, value: { seq: 1 } });
    assert.notDeepStrictEqual(theirs, first);
  });

  it("takes back a refused attempt alone, the sequence it took with it", async () => {
    const accountId = await makeAccount();

    const result = await writeWorkspace(
      { accountId, actor: PERSON },
      { answer: z.number(), opId: NO_OP },
      async (scope) => {
        const refused = await scope.savepoint(async (part) => {
          await addFolder(part, "refused");

          return refuse({ kind: "conflict" });
        });

        assert.deepStrictEqual(refused, { ok: false, refusal: { kind: "conflict" } });
        await addFolder(scope, "kept");
        const attempted = await scope.savepoint(async (part) => await addFolder(part, "attempted"));
        assert.partialDeepStrictEqual(attempted, { ok: true });

        return await scope.seq();
      },
    );

    assert.deepStrictEqual(result, { ok: true, value: 1 });
    assert.deepStrictEqual(await foldersOf(accountId), [
      { name: "attempted", seq: 1 },
      { name: "kept", seq: 1 },
    ]);
    assert.strictEqual(await headOf(accountId), 1);
  });

  it("moves the head once for a write that stamps, and never for one that is refused or fails", async () => {
    const accountId = await makeAccount();

    const stamps = await writeWorkspace(
      { accountId, actor: PERSON },
      { answer: z.array(z.number()), opId: NO_OP },
      async (scope) => [await scope.seq(), await scope.seq(), await scope.seq()],
    );

    assert.deepStrictEqual(stamps, { ok: true, value: [1, 1, 1] });

    const quiet = await writeWorkspace(
      { accountId, actor: PERSON },
      { answer: z.null(), opId: NO_OP },
      async () => null,
    );

    assert.deepStrictEqual(quiet, { ok: true, value: null });
    assert.strictEqual(await headOf(accountId), 1);

    const refused = await writeWorkspace(
      { accountId, actor: PERSON },
      { answer: z.string(), opId: NO_OP },
      async (scope) => {
        await addFolder(scope, "refused");

        return refuse({ kind: "not-found" });
      },
    );

    assert.deepStrictEqual(refused, { ok: false, refusal: { kind: "not-found" } });
    await assert.rejects(
      writeWorkspace(
        { accountId, actor: PERSON },
        { answer: z.string(), opId: NO_OP },
        async (scope) => {
          await addFolder(scope, "failed");
          throw new Error("a fault mid-write");
        },
      ),
      /a fault mid-write/u,
    );
    assert.strictEqual(await headOf(accountId), 1);
    assert.deepStrictEqual(await foldersOf(accountId), []);

    const next = await writeWorkspace(
      { accountId, actor: PERSON },
      { answer: z.number(), opId: NO_OP },
      async (scope) => await scope.seq(),
    );

    assert.deepStrictEqual(next, { ok: true, value: 2 });
  });

  it("kicks its jobs once a write that asked one commits, and never one that asked none or took its ask back", async () => {
    const accountId = await makeAccount();
    const kickJobs = mock.fn();
    const writer = { accountId, actor: PERSON, kickJobs };
    const batch = { kind: "meaning" as const, payload: { ids: [] } };

    const jobsOf = async () =>
      await db.select({ id: job.id }).from(job).where(eq(job.accountId, accountId));

    const written = await writeWorkspace(
      writer,
      { answer: z.null(), opId: NO_OP },
      async (scope) => {
        await scope.askJobs([{ ...batch, id: "sweep:kept" }]);

        return null;
      },
    );

    assert.deepStrictEqual(written, { ok: true, value: null });
    assert.deepStrictEqual(
      kickJobs.mock.calls.map((call) => call.arguments),
      [[accountId]],
    );

    kickJobs.mock.resetCalls();
    await writeWorkspace(writer, { answer: z.null(), opId: NO_OP }, async (scope) => {
      await scope.askJobs([]);
      await scope.savepoint(async (part) => {
        await part.askJobs([{ ...batch, id: "sweep:taken-back" }]);

        return refuse({ kind: "not-found" });
      });

      return null;
    });

    const refused = await writeWorkspace(
      writer,
      { answer: z.null(), opId: NO_OP },
      async (scope) => {
        await scope.askJobs([{ ...batch, id: "sweep:refused" }]);

        return refuse({ kind: "not-found" });
      },
    );

    assert.deepStrictEqual(refused, { ok: false, refusal: { kind: "not-found" } });
    assert.strictEqual(kickJobs.mock.callCount(), 0);
    assert.deepStrictEqual(await jobsOf(), [{ id: "sweep:kept" }]);
  });
});

const WORKSPACE_TABLES = Object.values(workspaceSchema).filter((value) => is(value, PgTable));

const rowsOf: (accountId: string) => Promise<Record<string, number>> = async (accountId: string) =>
  Object.fromEntries(
    await Promise.all(
      WORKSPACE_TABLES.map(async (table) => {
        const { accountId: owner } = getColumns(table);

        if (owner === undefined) {
          throw new Error(`${getTableName(table)} has no account_id`);
        }

        const [row] = await db.select({ rows: count() }).from(table).where(eq(owner, accountId));

        return [getTableName(table), row?.rows ?? 0];
      }),
    ),
  );

const linkedNote = (target: string) =>
  ({
    children: [
      { text: "about #inline " },
      { children: [{ text: "a page" }], type: "a", url: "https://example.com/page" },
      { children: [{ text: "" }], key: target, type: "mention", value: "Elsewhere" },
    ],
    id: "p1",
    type: "p",
  }) satisfies WorkspaceBlock;

const fillWorkspace = async (accountId: string) => {
  const elsewhere = await seedFile(accountId, { fields: noteFixture({ title: "Elsewhere" }) });

  const note = await seedFile(accountId, {
    blocks: [{ block: linkedNote(elsewhere.id), section: "note" }],
    fields: noteFixture({}),
  });

  const sha256 = "a".repeat(64);
  const changeSetId = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(workspaceState).values({ accountId, head: 3 });
    await tx.insert(purgedFile).values({ accountId, id: randomUUID(), seq: 2 });
    await tx.insert(changeSet).values({ accountId, id: changeSetId, threadId: "thread", turn: 1 });
    await tx
      .insert(changeSetFile)
      .values({ accountId, changeSetId, inverse: [], fileId: note.id, made: null });
    await tx.insert(changeSetBody).values({
      accountId,
      blocksBefore: [],
      changeSetId,
      fileId: note.id,
      versionAfter: 2,
      versionBefore: 1,
    });
    await tx
      .insert(changeSetState)
      .values({ accountId, after: [], before: [], changeSetId, key: "views" });
    await tx.insert(changeSetPurge).values({
      accountId,
      blocks: [],
      changeSetId,
      fields: noteFixture({ title: "Purged" }),
      files: [sha256],
      fileId: randomUUID(),
    });
    await tx
      .insert(opAnswer)
      .values({ accountId, answer: { written: true }, at: 1, opId: randomUUID() });
    await tx.insert(blob).values({
      accountId,
      bytes: 3,
      createdAt: 1,
      mime: "text/plain",
      pathname: `files/${accountId}/${sha256}/${randomUUID()}`,
      sha256,
      touchedAt: 1,
    });
    await tx.insert(fileBlob).values({ accountId, fileId: note.id, sha256 });
    await tx
      .insert(fileVersion)
      .values({ accountId, blocks: [], fileId: note.id, savedAt: 1, words: 0 });
    await tx
      .insert(publication)
      .values({ accountId, fileId: note.id, publishedAt: 1, slug: `slug-${accountId}` });
    await tx.insert(changeSetBlob).values({ accountId, changeSetId, fileId: note.id, sha256 });
    await tx.insert(job).values({
      accountId,
      createdAt: 1,
      id: `fill:${note.id}`,
      kind: "fill",
      payload: { fileId: note.id },
      runAt: 1,
    });
    await tx.insert(fileMeaning).values({
      accountId,
      embedding: Array.from({ length: MEANING_DIMENSIONS }, () => 0),
      fileId: note.id,
      textSha: sha256,
    });
  });
};

dbSuite("deleting an account", () => {
  it("empties every workspace table of its rows, and of no other account's", async () => {
    const gone = await makeAccount();
    const kept = await makeAccount();
    await fillWorkspace(gone);
    await fillWorkspace(kept);
    const held = await rowsOf(kept);
    assert.deepStrictEqual(
      Object.entries(held).filter(([, rows]) => rows === 0),
      [],
    );
    assert.deepStrictEqual(await rowsOf(gone), held);

    await db.delete(user).where(eq(user.id, gone));

    const left = await rowsOf(gone);
    assert.deepStrictEqual(
      Object.entries(left).filter(([, rows]) => rows > 0),
      [],
    );
    assert.deepStrictEqual(await rowsOf(kept), held);
  });
});
