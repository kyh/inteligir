import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { describe, it } from "node:test";

import { historyOf, vaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import { createBackup } from "./backup.ts";

const bareRepository = (dataDir: string) => {
  const url = path.join(dataDir, "backup.git");
  execFileSync("git", ["init", "--quiet", "--bare", "--initial-branch=main", url]);

  return url;
};

describe("the history", () => {
  it("records what changed and who changed it", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    dirs.write("Garden.md", "soil");
    await history.record({ by: null, what: "Changes from Obsidian" });
    dirs.write("Garden.md", "clay");
    await history.record({ by: "Claude", what: "Edit Garden.md" });

    assert.strictEqual(await history.record({ by: "Claude", what: "Nothing" }), null);

    assert.partialDeepStrictEqual(await history.versions("Garden.md", 10), [
      { by: "Claude", change: "Edit Garden.md" },
      { by: "Obsidian", change: "Changes from Obsidian" },
    ]);

    assert.deepStrictEqual(await history.versions("Other.md", 10), []);
  });

  it("gives back the bytes of any version, odd names and attachments included", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    const name = 'Café [1] "x" *.md'.replaceAll(/["*]/gu, "’");
    const bytes = Buffer.from([0, 1, 13, 10, 255]);
    dirs.write(name, "line\r\nline\n");
    fs.writeFileSync(path.join(dirs.root, "photo.png"), bytes);
    const version = await history.record({ by: "Claude", what: "Add" });
    dirs.write(name, "gone");

    const text = await history.bytesAt(version ?? "", name);
    assert.strictEqual(text.toString("utf-8"), "line\r\nline\n");
    assert.deepStrictEqual(await history.bytesAt(version ?? "", "photo.png"), bytes);
    await assert.rejects(history.bytesAt(version ?? "", "None.md"), /doesn't hold/u);
    await assert.rejects(history.bytesAt("--output=x", name), /isn't a version/u);
  });

  it("knows whether a file was deleted here or on another device", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    assert.strictEqual(await history.lastChangedHere("Here.md"), false);
    dirs.write("Here.md", "x");
    dirs.write("There.md", "x");
    await history.record({ by: null, what: "Changes from Obsidian" });
    dirs.files.remove("Here.md");
    // An assistant may call itself anything.
    await history.record({ by: "Obsidian", what: "Delete Here.md" });
    dirs.files.remove("There.md");
    await history.record({ by: null, what: "Changes from Obsidian" });

    assert.strictEqual(await history.lastChangedHere("Here.md"), true);
    assert.strictEqual(await history.lastChangedHere("There.md"), false);
  });

  it("leaves out Obsidian's own litter", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    dirs.write(".obsidian/workspace.json", "{}");
    dirs.write(".trash/Old.md", "x");
    dirs.write("Kept.md", "x");
    await history.record({ by: null, what: "Changes from Obsidian" });

    assert.deepStrictEqual([...(await history.heldPaths())], ["Kept.md"]);
  });
});

describe("the backup", () => {
  it("copies each version out, and an empty disk carries on from it", async () => {
    const first = vaultDirs();
    const history = await historyOf(first);
    const url = bareRepository(first.dataDir);
    const backup = createBackup({ history, target: { token: null, url } });
    assert.strictEqual(await backup.resume(), false);
    first.write("Garden.md", "soil");
    await history.record({ by: null, what: "Changes from Obsidian" });
    await Promise.all([backup.push(), backup.push()]);
    assert.partialDeepStrictEqual(backup.status(), { kind: "on", problem: null });

    const second = vaultDirs();
    const next = await historyOf(second);
    const resumed = createBackup({ history: next, target: { token: null, url } });

    assert.strictEqual(await resumed.resume(), true);
    assert.strictEqual(await next.head(), await history.head());
    second.write("Garden.md", "clay");
    await next.record({ by: null, what: "Changes from Obsidian" });
    await resumed.push();
    assert.partialDeepStrictEqual(resumed.status(), { problem: null });
  });

  it("never pushes to a repository anyone can read", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    dirs.write("Secret.md", "x");
    await history.record({ by: null, what: "Changes from Obsidian" });
    const asked: string[] = [];

    const server = createServer((request, response) => {
      asked.push(`${request.method ?? ""} ${request.url ?? ""}`);
      response.end("ok");
    }).listen(0);

    const address = server.address();
    const port = address instanceof Object ? address.port : 0;

    const backup = createBackup({
      history,
      target: { token: "secret", url: `http://127.0.0.1:${String(port)}/me/notes.git` },
    });

    await backup.push();
    server.close();

    assert.deepStrictEqual(asked, ["GET /me/notes.git/info/refs?service=git-upload-pack"]);
    assert.match(JSON.stringify(backup.status()), /is public/u);
  });
});
