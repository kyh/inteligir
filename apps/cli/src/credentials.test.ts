import { mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { credentialsPath, forgetHeld, readHeld, writeHeld } from "./credentials.ts";

const configHome = async () => await mkdtemp(path.join(tmpdir(), "inteligir-cli-"));

describe("the sign-in kept on this computer", () => {
  it("lives under the config home, readable only by its owner, and reads back as written", async () => {
    const file = credentialsPath({ XDG_CONFIG_HOME: await configHome() });

    const held = {
      bearer: "token.signature",
      email: "kai@example.test",
      site: "https://inteligir.com",
    };

    assert.strictEqual(await readHeld(file), null);
    await writeHeld(file, held);
    assert.deepStrictEqual(await readHeld(file), held);
    const { mode } = await stat(file);
    assert.strictEqual(mode % 0o1000, 0o600);
    assert.deepStrictEqual(JSON.parse(await readFile(file, "utf-8")), held);

    await forgetHeld(file);
    assert.strictEqual(await readHeld(file), null);
  });

  it("reads a file it can't make sense of as signed out", async () => {
    const file = credentialsPath({ XDG_CONFIG_HOME: await configHome() });
    await writeHeld(file, { bearer: "b", email: "e", site: "https://inteligir.com" });
    await writeFile(file, "{ half");
    assert.strictEqual(await readHeld(file), null);
    await writeFile(file, JSON.stringify({ bearer: "b", email: "e", site: "not an address" }));
    assert.strictEqual(await readHeld(file), null);
  });
});
