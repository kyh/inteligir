import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { fileMeaning, job } from "@repo/db/workspace-schema";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it, mock } from "node:test";

import { FILE_STORE } from "../blobs/blob-store-of.ts";
import { keepBlob } from "../blobs/keep-blob.ts";
import { fileTextRun } from "../fill/file-text-run.ts";
import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { env } from "../env.ts";
import { nearWords } from "../meaning/meaning-sql.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { aiReadingOn } from "./ai-reading.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const MP3 = Uint8Array.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const savedRecording = async (accountId: string, workspace: Workspace) => {
  const kept = await keepBlob({ accountId, actor: { kind: "fill" } }, MP3, "audio/mpeg");

  if (!kept.ok) {
    throw new Error("the recording was not kept");
  }

  const savedAt = Date.now();
  const id = mintWorkspaceId(savedAt);
  await workspace.files.upload({
    id,
    name: "standup.mp3",
    parentId: null,
    savedAt,
    sha: kept.value,
  });

  return id;
};

const listener = () => {
  const heard: string[] = [];

  const run = fileTextRun({
    file: async (kind) => {
      heard.push(kind);

      return await Promise.resolve(["0:00 Ship the heron tracker by Friday."]);
    },
    video: async () => await Promise.resolve([]),
  });

  return { heard, runs: { ...JOB_RUNS, "file-text": leasedRun(run) } };
};

const drainedWith = async (accountId: string, { runs }: ReturnType<typeof listener>) => {
  // The settling wait on meaning is skipped, so one drain runs everything owed.
  await db.update(job).set({ runAt: 0 }).where(eq(job.accountId, accountId));
  await drainJobs({ accountId, budgetMs: 10_000, runs });
};

const embedded = async (accountId: string) => {
  const rows = await db
    .select({ id: fileMeaning.fileId })
    .from(fileMeaning)
    .where(eq(fileMeaning.accountId, accountId));

  return new Set(rows.map(({ id }) => id));
};

dbSuite("AI reading", () => {
  it("is on until the person turns it off, and answers a resend as it did", async () => {
    const { accountId, workspace } = await personalWorkspace();
    assert.deepStrictEqual(await workspace.aiReading.status(), { enabled: true });

    const off = { enabled: false, opId: crypto.randomUUID() };
    assert.deepStrictEqual(await workspace.aiReading.setEnabled(off), { enabled: false });
    assert.deepStrictEqual(await workspace.aiReading.status(), { enabled: false });

    await workspace.aiReading.setEnabled({ enabled: true });
    assert.deepStrictEqual(await workspace.aiReading.setEnabled(off), { enabled: false });
    assert.strictEqual(await aiReadingOn(db, accountId), true);
  });

  it("sends nothing to a model while off, then reads what it passed over once on", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await workspace.aiReading.setEnabled({ enabled: false });
    const recording = await savedRecording(accountId, workspace);
    const { file: note } = await workspace.files.createNote({ markdown: "Water the garden." });

    const off = listener();
    await drainedWith(accountId, off);
    assert.deepStrictEqual(off.heard, []);
    assert.deepStrictEqual(await embedded(accountId), new Set());
    assert.partialDeepStrictEqual(await workspace.search({ query: "garden" }), {
      hits: [{ id: note.id }],
    });

    await workspace.aiReading.setEnabled({ enabled: true });
    const on = listener();
    await drainedWith(accountId, on);
    await drainedWith(accountId, on);
    assert.deepStrictEqual(on.heard, ["audio"]);
    assert.deepStrictEqual(await embedded(accountId), new Set([note.id, recording]));
  });

  it("sends nothing when turned off while the recording is being fetched", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await savedRecording(accountId, workspace);
    const read = FILE_STORE.read.bind(FILE_STORE);

    const fetched = mock.method(FILE_STORE, "read", async (...asked: Parameters<typeof read>) => {
      await workspace.aiReading.setEnabled({ enabled: false });

      return await read(...asked);
    });

    try {
      const { heard, runs } = listener();
      await drainedWith(accountId, { heard, runs });
      assert.strictEqual(fetched.mock.callCount(), 1);
      assert.deepStrictEqual(heard, []);
    } finally {
      fetched.mock.restore();
    }
  });

  it("tells the person's other devices when it changes", async () => {
    const { workspace } = await personalWorkspace();
    const { head } = await workspace.changes({});
    await workspace.aiReading.setEnabled({ enabled: false });
    assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
      moved: { tree: true },
    });
  });

  it("matches a search by meaning only while on", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const { file: note } = await workspace.files.createNote({
      markdown: "Herons wade the marsh at dawn.",
    });

    await drainedWith(accountId, listener());

    assert.deepStrictEqual(await nearWords(db, accountId, "herons at dawn", 5), [note.id]);

    await workspace.aiReading.setEnabled({ enabled: false });
    assert.deepStrictEqual(await nearWords(db, accountId, "herons at dawn", 5), []);
  });

  it("still finds a file by its words when the model can't answer", async () => {
    const { workspace } = await personalWorkspace();
    const { file: note } = await workspace.files.createNote({ markdown: "Water the garden." });
    const warned = mock.method(console, "warn", () => null);
    const key = mock.property(env, "AI_GATEWAY_API_KEY", "suite-only-key");

    const gateway = mock.method(
      globalThis,
      "fetch",
      async () => await Promise.resolve(new Response("{}", { status: 500 })),
    );

    try {
      const page = await workspace.listing.page({
        limit: 20,
        meaning: true,
        scope: { kind: "all" },
        words: "garden",
      });

      assert.deepStrictEqual(
        page.files.map(({ id }) => id),
        [note.id],
      );
      assert.partialDeepStrictEqual(warned.mock.calls[0]?.arguments, [
        { event: "meaning-search-failed" },
      ]);
    } finally {
      gateway.mock.restore();
      key.mock.restore();
      warned.mock.restore();
    }
  });

  it("refuses to read a recording again while off, and says why", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const id = await savedRecording(accountId, workspace);
    await workspace.aiReading.setEnabled({ enabled: false });
    await assert.rejects(workspace.files.refresh({ id }), /AI reading is off/u);
  });
});
