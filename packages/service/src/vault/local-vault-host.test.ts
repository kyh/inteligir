import assert from "node:assert/strict";
import { access, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { VaultUnavailableError } from "@repo/contract/vault/owner-contract";
import { FAKE_CLIENT } from "@repo/vault-engine/test-support/vault-dirs.test-utils";

import { createEngineClient } from "./engine-client.ts";
import { ensureEngine } from "./engine-start.ts";
import { localVaultHost } from "./local-vault-host.ts";
import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";

const dir = await mkdtemp(path.join(tmpdir(), "vault-host-"));
const host = localVaultHost({ client: FAKE_CLIENT, dir });

after(async () => {
  await host.remove();
});

const health = async () =>
  await createEngineClient({ originOf: async () => await host.open() }).engine.health();

describe("the engine beside the server", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  it("is started once however many ask at once, and answers the site alone", async () => {
    const [origin, ...others] = await Promise.all([host.open(), host.open(), host.open()]);
    assert.deepStrictEqual(others, [origin, origin]);
    await health();

    const stranger = await fetch(`${origin}/engine/health`, { method: "POST" });
    assert.strictEqual(stranger.status, 401);
  });

  it("gives way to the engine of a newer deployment", async () => {
    const origin = await host.open();
    const { build } = await health();
    let asked = 0;

    await assert.rejects(
      ensureEngine({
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
    assert.deepStrictEqual(await health(), { build });
  });

  it("is gone with its folder once removed", async () => {
    const origin = await host.open();
    await host.remove();
    await assert.rejects(fetch(origin));
    await assert.rejects(access(dir));
  });
});
