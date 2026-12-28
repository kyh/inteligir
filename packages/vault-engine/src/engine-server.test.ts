import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { VAULT_BY_HEADER } from "@repo/contract/rpc/vault-contract";
import type { vaultEngineContract } from "@repo/contract/rpc/vault-contract";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { serveEngine } from "./engine-server.ts";
import { openSyncedVault } from "./synced-vault.ts";
import {
  clientOf,
  COMMAND_PATH,
  FAST,
  LEVEL,
  vaultDirs,
} from "./test-support/vault-dirs.test-utils.ts";
import type { VaultDirs } from "./test-support/vault-dirs.test-utils.ts";

const TOKEN = "a token no shorter than thirty-two characters";
const PATIENT = { interval: 10, timeout: 10_000 };

const stops: (() => Promise<void>)[] = [];

afterEach(async () => {
  await Promise.all(
    stops.splice(0).map(async (stop) => {
      await stop();
    }),
  );
});

const FREE_PORT = 0;

const engineOn = async (dirs: VaultDirs, { idleMs = 60_000, port = FREE_PORT } = {}) => {
  let opened = 0;
  let stopped = false;

  const engine = await serveEngine({
    build: "build-1",
    idleMs,
    onStopped: () => {
      stopped = true;
    },
    open: async () => {
      opened += 1;

      return await openSyncedVault({
        client: clientOf(dirs),
        commandPath: COMMAND_PATH,
        dataDir: dirs.dataDir,
        levelWaitMs: 2000,
        syncTimings: FAST,
      });
    },
    port,
    token: TOKEN,
  });

  stops.push(engine.stop);

  const clientFor = (token: string, by = ""): ContractRouterClient<typeof vaultEngineContract> =>
    createORPCClient(
      new RPCLink({
        headers: { [VAULT_BY_HEADER]: encodeURIComponent(by), authorization: `Bearer ${token}` },
        origin: `http://127.0.0.1:${String(engine.port)}`,
        url: "/",
      }),
    );

  return { clientFor, engine, opened: () => opened, stopped: () => stopped };
};

const connect = async (
  dirs: VaultDirs,
  client: ContractRouterClient<typeof vaultEngineContract>,
) => {
  dirs.script(LEVEL);
  await client.owner.obsidian.signIn({
    code: "",
    email: "me@example.com",
    password: "right password",
  });
  await client.owner.obsidian.chooseVault({ encryptionPassword: "", vaultId: "vault-1" });
  await client.tools.syncStatus();
};

describe("the engine's door", () => {
  it("opens for its token alone", async () => {
    const { engine, opened } = await engineOn(vaultDirs());

    const answer = await fetch(`http://127.0.0.1:${String(engine.port)}/owner/status`, {
      headers: { authorization: "Bearer another" },
      method: "POST",
    });

    assert.strictEqual(answer.status, 401);
    assert.strictEqual(opened(), 0);
  });

  it("answers its health without waking the vault", async () => {
    const { clientFor, opened } = await engineOn(vaultDirs());

    assert.deepStrictEqual(await clientFor(TOKEN).engine.health(), { build: "build-1" });
    assert.strictEqual(opened(), 0);
  });

  it("does what it is asked in the asker's name, and says why it won't", async () => {
    const dirs = vaultDirs();
    const { clientFor } = await engineOn(dirs);
    const client = clientFor(TOKEN, "Clôde");
    await connect(dirs, client);

    await assert.rejects(client.tools.notes.create({ path: "A", text: "a" }), {
      code: "SERVICE_UNAVAILABLE",
      message: /read-only/u,
    });

    await client.owner.sync.setMode({ mode: "two-way" });
    await client.tools.notes.create({ path: "A", text: "a" });

    await assert.rejects(client.tools.notes.create({ path: "A", text: "b" }), {
      code: "UNPROCESSABLE_CONTENT",
    });

    const { versions } = await client.tools.versions.list({});
    assert.strictEqual(versions[0]?.by, "Clôde");
  });

  it("rests when nothing is asked, and wakes for the next call", async () => {
    const dirs = vaultDirs();
    const { clientFor, opened } = await engineOn(dirs, { idleMs: 200 });
    const client = clientFor(TOKEN);
    await connect(dirs, client);
    assert.ok(dirs.running());

    await waitFor(() => {
      assert.ok(!dirs.running());
    }, PATIENT);

    const starts = dirs.starts();
    assert.partialDeepStrictEqual(await client.tools.syncStatus(), { sync: { kind: "synced" } });
    assert.strictEqual(dirs.starts(), starts + 1);
    assert.strictEqual(opened(), 1);
  });

  it("writes everything down before it stops", async () => {
    const dirs = vaultDirs();
    const { clientFor, stopped } = await engineOn(dirs);
    const client = clientFor(TOKEN);
    await connect(dirs, client);

    assert.deepStrictEqual(await client.engine.stop(), { done: true });
    await waitFor(() => {
      assert.ok(stopped());
    }, PATIENT);
    assert.ok(!dirs.running());
  });

  it("refuses to start twice on one port, before it opens the vault", async () => {
    const dirs = vaultDirs();
    const { engine } = await engineOn(dirs);

    await assert.rejects(engineOn(dirs, { port: engine.port }), { code: "EADDRINUSE" });
  });
});
