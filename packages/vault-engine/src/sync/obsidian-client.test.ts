import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clientOf, vaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import { reasonOf } from "./obsidian-client.ts";

describe("Obsidian's client", () => {
  it("signs in, and says what stopped it", async () => {
    const client = clientOf(vaultDirs());

    assert.deepStrictEqual(await client.signIn("me@example.com", "wrong", ""), {
      kind: "refused",
      message: "Login failed, please double check your email and password.",
    });

    assert.strictEqual(client.signedIn(), false);

    assert.deepStrictEqual(await client.signIn("two-factor@example.com", "right password", ""), {
      kind: "needs-code",
    });

    assert.deepStrictEqual(
      await client.signIn("two-factor@example.com", "right password", "123456"),
      { kind: "signed-in" },
    );

    assert.strictEqual(client.signedIn(), true);
  });

  it("sets up a vault, then holds the mode it is given", async () => {
    const client = clientOf(vaultDirs());
    assert.strictEqual(client.vault(), null);
    assert.deepStrictEqual(await client.listVaults(), [{ id: "vault-1", name: "Notes" }]);
    await assert.rejects(client.setUp("vault-1", "wrong"), /Wrong encryption password/u);

    await client.setUp("vault-1", "");
    await client.setMode("read-only");
    assert.deepStrictEqual(client.vault(), { id: "vault-1", mode: "read-only", name: "Notes" });

    await client.setMode("two-way");
    assert.strictEqual(client.vault()?.mode, "two-way");
  });

  it("finds the sentence in an error", () => {
    assert.strictEqual(reasonOf("Setup failed: TypeError: No.\n    at x (y:1:1)"), "No.");
    assert.strictEqual(reasonOf("Login failed: s [Error]: No.\n    at x (y:1:1)"), "No.");
    assert.strictEqual(reasonOf("\n"), "Obsidian's sync client gave no reason.");
  });
});
