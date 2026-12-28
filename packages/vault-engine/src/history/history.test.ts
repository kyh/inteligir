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
  it("copies each version out, and a new disk carries on from it", async () => {
    const first = vaultDirs();
    const history = await historyOf(first);
    const target = { repository: bareRepository(first.dataDir), token: null };
    const backup = createBackup({ history, target: () => target });
    assert.strictEqual(await backup.adopt(target), null);
    first.write("Garden.md", "soil");
    await history.record({ by: "Claude", what: "Create Garden.md" });
    await Promise.all([backup.push(), backup.push()]);
    assert.partialDeepStrictEqual(backup.status(), { kind: "on", problem: null });

    // Empty, and one that already recorded what the first sync brought.
    for (const synced of [false, true]) {
      const second = vaultDirs();
      const next = await historyOf(second);
      second.write("Garden.md", "clay");

      if (synced) {
        await next.record({ by: null, what: "Changes from Obsidian" });
      }

      const carried = createBackup({ history: next, target: () => target });
      assert.strictEqual(await carried.adopt(target), null);
      await next.record({ by: null, what: "Changes from Obsidian" });

      const versions = await next.versions("Garden.md", 10);
      const oldest = versions.find(({ change }) => change === "Create Garden.md");
      assert.strictEqual(String(await next.bytesAt("HEAD", "Garden.md")), "clay");
      assert.strictEqual(String(await next.bytesAt(oldest?.version ?? "", "Garden.md")), "soil");
      await carried.push();
      assert.partialDeepStrictEqual(carried.status(), { problem: null });
    }
  });

  it("refuses a repository that holds something else, and leaves it alone", async () => {
    const dirs = vaultDirs();
    const history = await historyOf(dirs);
    const repository = bareRepository(dirs.dataDir);
    const code = fs.mkdtempSync(path.join(dirs.dataDir, "code-"));
    const person = ["-c", "user.name=Me", "-c", "user.email=me@example.com"];
    execFileSync("git", ["init", "--quiet", "--initial-branch=main", code]);
    execFileSync("git", [
      "-C",
      code,
      ...person,
      "commit",
      "--quiet",
      "--allow-empty",
      "-m",
      "Code",
    ]);
    execFileSync("git", ["-C", code, "push", "--quiet", repository, "main"]);
    dirs.write("Garden.md", "soil");
    await history.record({ by: null, what: "Changes from Obsidian" });

    const backup = createBackup({ history, target: () => null });
    assert.match((await backup.adopt({ repository, token: null })) ?? "", /something else/u);
    const held = await history.versions(null, 10);
    assert.strictEqual(held.length, 1);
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
      target: () => ({
        repository: `http://127.0.0.1:${String(port)}/me/notes`,
        token: "secret",
      }),
    });

    await backup.push();
    server.close();

    assert.deepStrictEqual(asked, ["GET /me/notes/info/refs?service=git-upload-pack"]);
    assert.match(JSON.stringify(backup.status()), /is public/u);
  });
});
