import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { VaultUnavailableError } from "@repo/contract/rpc/vault-contract";
import { FAKE_CLIENT } from "@repo/vault-engine/test-support/vault-dirs.test-utils";

import { createEngineClient } from "./engine-client.ts";
import { ensureEngine } from "./engine-start.ts";
import { localVaultHost } from "./local-vault-host.ts";

const dir = await mkdtemp(path.join(tmpdir(), "vault-host-"));
const host = localVaultHost({ clientCommand: FAKE_CLIENT, dir });

after(async () => {
  await host.stopAll();
  await rm(dir, { force: true, recursive: true });
});

const healthOf = async (accountId: string, asAccount = accountId) =>
  await createEngineClient({ originOf: async () => await host.open(accountId) }).engine.health(
    undefined,
    {
      context: { accountId: asAccount, by: "" },
    },
  );

describe("an account's engine", () => {
  it("is started once however many ask at once, and answers its own account alone", async () => {
    const origins = await Promise.all([host.open("one"), host.open("one"), host.open("one")]);
    assert.strictEqual(new Set(origins).size, 1);
    assert.notStrictEqual(await host.open("two"), origins[0]);

    await healthOf("one");
    await assert.rejects(healthOf("one", "two"));
  });

  it("gives way to the engine of a newer deployment", async () => {
    const origin = await host.open("three");
    const { build } = await healthOf("three");
    let asked = 0;

    // The newer engine's start finds the port free, so the older one has ended.
    await assert.rejects(
      ensureEngine({
        accountId: "three",
        build: "newer",
        origin,
        start: async () => {
          asked += 1;
          await assert.rejects(fetch(origin));
          throw new VaultUnavailableError();
        },
      }),
      VaultUnavailableError,
    );

    assert.strictEqual(asked, 1);
    assert.deepStrictEqual(await healthOf("three"), { build });
  });
});
