import assert from "node:assert/strict";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { openSettings } from "./settings.ts";
import type { SyncMode } from "./sync/obsidian-client.ts";
import {
  clientOf,
  COMMAND_PATH,
  FAST,
  LEVEL,
  vaultDirs,
} from "./test-support/vault-dirs.test-utils.ts";
import type { VaultDirs } from "./test-support/vault-dirs.test-utils.ts";
import { createVaultServer } from "./vault-server.ts";
import type { VaultServer } from "./vault-server.ts";

const PATIENT = { interval: 10, timeout: 10_000 };

const opened: VaultServer[] = [];

const open = async (dirs: VaultDirs, mode: SyncMode = "two-way") => {
  const settings = openSettings(path.join(dirs.dataDir, "settings.db"));

  const vault = await createVaultServer({
    backupTarget: null,
    client: clientOf(dirs),
    commandPath: COMMAND_PATH,
    dataDir: dirs.dataDir,
    settings,
    syncTimings: FAST,
    vaultRoot: dirs.root,
  });

  opened.push(vault);
  settings.setMode(mode);
  await vault.setup.signIn("me@example.com", "right password", "");

  if (vault.setup.vaultName() === null) {
    await vault.setup.chooseVault("vault-1", "");
  }

  return vault;
};

const synced = async (vault: VaultServer) => {
  await waitFor(() => {
    assert.strictEqual(vault.syncStatus().kind, "synced");
  }, PATIENT);
};

afterEach(async () => {
  await Promise.all(
    opened.splice(0).map(async (vault) => {
      await vault.stop();
    }),
  );
});

describe("changing the vault", () => {
  it("takes no change while it is read-only, or not yet level with Obsidian", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const readOnly = await open(dirs, "read-only");
    await synced(readOnly);
    await assert.rejects(readOnly.create("Claude", "A", "x"), /read-only/u);

    dirs.script([{ print: "Connecting..." }]);
    await readOnly.setMode("two-way");
    await assert.rejects(readOnly.create("Claude", "A", "x"), /catching up/u);
    assert.ok(!dirs.has("A.md"));
  });

  it("records what the person did apart from what the assistant did, and undoes either", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);

    await vault.create("Claude", "Garden", "soil\n");
    dirs.write("Garden.md", "soil\nmine\n");

    const { version } = vault.read("Garden.md");
    await vault.edit("Claude", "Garden.md", version, [{ newText: "clay", oldText: "soil" }]);

    const versions = await vault.versions("Garden.md", 10);

    assert.deepStrictEqual(
      versions.map(({ by, change }) => `${by}: ${change}`),
      ["Claude: Edit Garden.md", "Obsidian: Changes from Obsidian", "Claude: Create Garden.md"],
    );

    await vault.restore("Claude", "Garden.md", versions[1]?.version ?? "");
    assert.strictEqual(dirs.read("Garden.md"), "soil\nmine\n");
  });

  it("records what the first sync brought without waiting for the hour", async () => {
    const dirs = vaultDirs();
    dirs.script([{ text: "soil\n", write: "Garden.md" }, ...LEVEL]);
    const vault = await open(dirs, "read-only");

    await waitFor(async () => {
      const versions = await vault.versions("Garden.md", 10);
      assert.deepStrictEqual(
        versions.map(({ by }) => by),
        ["Obsidian"],
      );
    }, PATIENT);
  });

  it("brings back a deleted note, and the whole vault", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);
    await vault.create("Claude", "A", "a");
    await vault.create("Claude", "B", "b");
    const [whole] = await vault.versions(null, 1);

    await vault.delete("Claude", "A.md");
    await vault.move("Claude", "B.md", "Folder/C.md");
    const [, before] = await vault.versions("A.md", 2);
    await vault.restore("Claude", "A.md", before?.version ?? "");
    assert.strictEqual(dirs.read("A.md"), "a");

    await vault.create("Claude", "New", "n");
    const did = await vault.restoreEverything("Claude", whole?.version ?? "");

    assert.deepStrictEqual(did, { removed: 2, restored: 1 });
    assert.strictEqual(dirs.read("B.md"), "b");
    assert.ok(!dirs.has("New.md"));
    assert.ok(!dirs.has("Folder/C.md"));
  });

  it("lets one of two edits made from the same read through", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);
    const { version } = await vault.create("Claude", "A", "one\ntwo\n");

    const answers = await Promise.allSettled([
      vault.edit("Claude", "A.md", version, [{ newText: "1", oldText: "one" }]),
      vault.edit("ChatGPT", "A.md", version, [{ newText: "2", oldText: "two" }]),
    ]);

    assert.deepStrictEqual(
      answers.map(({ status }) => status),
      ["fulfilled", "rejected"],
    );

    assert.strictEqual(dirs.read("A.md"), "1\ntwo\n");
  });
});

const vaultWithTwoNotes = async (mode: SyncMode) => {
  const dirs = vaultDirs();
  dirs.script(LEVEL);
  const vault = await open(dirs, mode);
  await synced(vault);
  dirs.write("Kept.md", "kept");
  dirs.write("Deleted by Claude.md", "x");
  await vault.record();

  return { dirs, vault };
};

describe("files missing from the server's copy", () => {
  it("come back from the history before the sync could delete them everywhere", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await vault.delete("Claude", "Deleted by Claude.md");
    dirs.files.remove("Kept.md");

    dirs.serverHolds([
      { path: "Kept.md" },
      { path: "Deleted by Claude.md" },
      { deleted: true, path: "Deleted on the phone.md" },
      { folder: true, path: "Empty folder" },
    ]);

    await vault.resume();
    await synced(vault);

    assert.strictEqual(dirs.read("Kept.md"), "kept");
    assert.ok(!dirs.has("Deleted by Claude.md"));
    assert.ok(!dirs.has("Deleted on the phone.md"));
    assert.ok(dirs.has("Empty folder"));
  });

  it("stop the sync when the history never held them, until the vault is downloaded again", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    dirs.serverHolds([{ path: "Never seen.md" }, { path: "Kept.md" }]);
    const starts = dirs.starts();
    await vault.resume();

    assert.match(JSON.stringify(vault.syncStatus()), /Never seen\.md/u);
    assert.strictEqual(dirs.starts(), starts);
    await assert.rejects(vault.create("Claude", "A", "x"), /stopped/u);

    dirs.script([{ text: "from Obsidian", write: "Never seen.md" }, ...LEVEL]);
    await vault.downloadAgain();
    await synced(vault);

    assert.strictEqual(dirs.read("Never seen.md"), "from Obsidian");
    assert.ok(!dirs.has("Kept.md"));
    const [version] = await vault.versions("Kept.md", 1);
    assert.ok(version !== undefined);
  });
});

describe("saving a page", () => {
  it("writes a note with its link, and finds it again under any spelling of the link", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);

    const page = {
      article: "# Soil\n\nText.",
      savedAt: "2026-12-28T10:00:00Z",
      tags: ["garden"],
      title: 'Soil: a "guide" [2026] / part #1',
      url: "https://example.com/soil?utm_source=x&page=1",
    };

    const saved = await vault.save("Extension", page);
    assert.deepStrictEqual(saved, {
      created: true,
      path: "Bookmarks/Soil a guide 2026 part 1.md",
    });

    assert.strictEqual(
      dirs.read(saved.path),
      `---
url: https://example.com/soil?page=1
title: 'Soil: a "guide" [2026] / part #1'
saved: 2026-12-28
tags:
  - garden
---

# Soil

Text.
`,
    );

    assert.deepStrictEqual(
      await vault.save("Extension", {
        ...page,
        title: "Other",
        url: "https://example.com/soil?page=1",
      }),
      { created: false, path: saved.path },
    );

    const other = await vault.save("Extension", { ...page, url: "https://example.com/other" });
    assert.strictEqual(other.path, "Bookmarks/Soil a guide 2026 part 1 2.md");
  });
});
