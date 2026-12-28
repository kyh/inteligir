import assert from "node:assert/strict";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { diskFile } from "../disk-file.ts";
import { clientOf, FAST, LEVEL, vaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import type { VaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import { createSyncSupervisor } from "./sync-supervisor.ts";
import type { SyncSupervisor, SyncTimings } from "./sync-supervisor.ts";

const PATIENT = { interval: 10, timeout: 10_000 };

let running: SyncSupervisor | null = null;

const supervise = (
  dirs: VaultDirs,
  { blocked = [], timings = {} }: { blocked?: string[]; timings?: Partial<SyncTimings> } = {},
) => {
  const client = clientOf(dirs);

  running = createSyncSupervisor({
    onLevel: () => {
      // Recording a version is the vault server's, and its suite's.
    },
    pauseNote: diskFile(path.join(dirs.dataDir, "paused")),
    prepare: async () => blocked.shift() ?? null,
    ready: () => true,
    startClient: () => client.startSync(),
    timings: { ...FAST, ...timings },
  });

  return running;
};

afterEach(async () => {
  await running?.stop();
  running = null;
});

describe("keeping the sync client running", () => {
  it("counts as synced only once the client says so", async () => {
    const dirs = vaultDirs();
    dirs.script([{ print: "Connecting..." }, { waitMs: 100 }, ...LEVEL]);
    const sync = supervise(dirs);
    await sync.restart();

    assert.strictEqual(sync.status().kind, "catching-up");
    assert.strictEqual(sync.lastSyncedAt(), null);
    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "synced");
    }, PATIENT);
    assert.ok(sync.lastSyncedAt() !== null);
  });

  it("starts it again when it ends, and says what it complained of", async () => {
    const dirs = vaultDirs();
    dirs.script([{ complain: "Your subscription to Obsidian Sync has expired" }, { exit: 1 }]);
    const sync = supervise(dirs);
    await sync.restart();
    await waitFor(() => {
      assert.ok(dirs.starts() >= 2);
    }, PATIENT);

    assert.deepStrictEqual(sync.status(), {
      kind: "catching-up",
      problem: "Your subscription to Obsidian Sync has expired",
    });

    dirs.script(LEVEL);
    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "synced");
    }, PATIENT);
  });

  it("restarts it when it goes quiet", async () => {
    const dirs = vaultDirs();
    dirs.script([{ print: "Connecting..." }]);
    const sync = supervise(dirs, { timings: { quietMs: 400 } });
    await sync.restart();
    await waitFor(() => {
      assert.ok(dirs.starts() >= 2);
    }, PATIENT);

    assert.match(JSON.stringify(sync.status()), /went quiet/u);
  });

  it("stops it for good when it deletes too much", async () => {
    const dirs = vaultDirs();

    const deleting = Array.from({ length: 21 }, (_, index) => ({
      print: `Deleting remote file Note ${String(index)}.md`,
    }));

    dirs.script([...LEVEL, ...deleting.slice(1)]);
    const sync = supervise(dirs);
    await sync.restart();
    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "synced");
    }, PATIENT);

    dirs.script([...deleting, ...LEVEL]);
    await sync.restart();
    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "paused");
    }, PATIENT);
    const starts = dirs.starts();
    await sync.stop();
    await sync.restart();

    assert.strictEqual(sync.status().kind, "paused");
    assert.strictEqual(dirs.starts(), starts);
  });

  it("doesn't start it while the check before it finds something", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const sync = supervise(dirs, { blocked: ["Files are missing."] });
    await sync.restart();

    assert.deepStrictEqual(sync.status(), { kind: "paused", reason: "Files are missing." });
    assert.strictEqual(dirs.starts(), 0);

    await sync.resume();
    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "synced");
    }, PATIENT);
  });

  it("no longer counts as synced once the last time is long ago", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const sync = supervise(dirs, { timings: { staleMs: 200 } });
    await sync.restart();
    await waitFor(() => {
      assert.ok(sync.lastSyncedAt() !== null);
    }, PATIENT);

    await waitFor(() => {
      assert.strictEqual(sync.status().kind, "catching-up");
    }, PATIENT);
  });
});
