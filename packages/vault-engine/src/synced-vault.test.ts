import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import type { SyncMode } from "@repo/contract/rpc/vault-contract";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import {
  clientOf,
  COMMAND_PATH,
  FAST,
  LEVEL,
  vaultDirs,
} from "./test-support/vault-dirs.test-utils.ts";
import type { VaultDirs } from "./test-support/vault-dirs.test-utils.ts";
import { openSyncedVault } from "./synced-vault.ts";
import type { SyncedVault } from "./synced-vault.ts";

const PATIENT = { interval: 10, timeout: 10_000 };

const opened: SyncedVault[] = [];

/** The vault on a disk, as the engine opens it: a second one stands for a machine started again. */
const openOn = async (dirs: VaultDirs) => {
  const vault = await openSyncedVault({
    client: clientOf(dirs),
    commandPath: COMMAND_PATH,
    dataDir: dirs.dataDir,
    levelWaitMs: 500,
    syncTimings: FAST,
  });

  opened.push(vault);

  return vault;
};

const synced = async (vault: SyncedVault) => {
  await waitFor(() => {
    assert.strictEqual(vault.status().sync.kind, "synced");
  }, PATIENT);
};

const open = async (dirs: VaultDirs, mode: SyncMode = "two-way") => {
  const vault = await openOn(dirs);
  await vault.signIn("me@example.com", "right password", "");
  await vault.chooseVault("vault-1", "");

  if (mode === "two-way") {
    await synced(vault);
    await vault.setMode(mode);
  }

  return vault;
};

afterEach(async () => {
  await Promise.all(
    opened.splice(0).map(async (vault) => {
      await vault.rest();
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

    const { version } = await vault.read("Garden.md");
    await vault.edit("Claude", "Garden.md", version, [{ newText: "clay", oldText: "soil" }]);

    const versions = await vault.versions("Garden.md", 10);

    assert.deepStrictEqual(
      versions.map(({ by, change }) => `${by}: ${change}`),
      ["Claude: Edit Garden.md", "Obsidian: Changes from Obsidian", "Claude: Create Garden.md"],
    );

    await vault.restore("Claude", "Garden.md", versions[1]?.version ?? "");
    assert.strictEqual(dirs.read("Garden.md"), "soil\nmine\n");
  });

  it("records what the first sync brought at once", async () => {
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
    const did = await vault.restoreVault("Claude", whole?.version ?? "");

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

    assert.match(JSON.stringify(vault.status()), /Never seen\.md/u);
    assert.strictEqual(dirs.starts(), starts);
    await assert.rejects(vault.create("Claude", "A", "x"), /paused/u);

    dirs.script([{ text: "from Obsidian", write: "Never seen.md" }, ...LEVEL]);
    await vault.downloadAgain();
    await synced(vault);

    assert.strictEqual(dirs.read("Never seen.md"), "from Obsidian");
    assert.ok(!dirs.has("Kept.md"));
    const [version] = await vault.versions("Kept.md", 1);
    assert.ok(version !== undefined);
  });
});

/** The disk as a machine that stopped short leaves it: the folder as it says, and the marker still there. */
const crashed = async (damage: (dirs: VaultDirs) => void) => {
  const { dirs, vault } = await vaultWithTwoNotes("two-way");
  await vault.rest();
  opened.length = 0;
  dirs.serverHolds([{ path: "Kept.md" }, { path: "Deleted by Claude.md" }]);
  fs.writeFileSync(path.join(dirs.dataDir, "running"), "");
  damage(dirs);
  const starts = dirs.starts();

  return { dirs, starts };
};

describe("a machine that starts again", () => {
  it("carries on from the copy it left when it stopped cleanly", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await vault.rest();
    dirs.serverHolds([{ path: "Kept.md" }]);
    const again = await openOn(dirs);
    await again.wake();
    await synced(again);

    assert.strictEqual(dirs.read("Kept.md"), "kept");
    assert.ok(dirs.remembersServer());
    assert.strictEqual(again.status().mode, "two-way");
  });

  for (const [what, damage] of [
    [
      "an empty folder",
      (dirs: VaultDirs) => {
        fs.rmSync(dirs.root, { recursive: true });
        fs.mkdirSync(dirs.root);
      },
    ],
    [
      "a folder that is half there",
      (dirs: VaultDirs) => {
        dirs.files.remove("Kept.md");
      },
    ],
    [
      "a note cut short",
      (dirs: VaultDirs) => {
        dirs.write("Kept.md", "ke");
      },
    ],
  ] as const) {
    it(`gives Obsidian nothing of ${what}, and downloads the vault afresh`, async () => {
      const { dirs, starts } = await crashed(damage);
      dirs.script([{ list: "seen.json" }, { text: "kept", write: "Kept.md" }, ...LEVEL]);
      const vault = await openOn(dirs);
      await vault.wake();
      await synced(vault);

      // What the client found when it started: no file it could call changed, and no memory of the
      // server's list, without which it can call none deleted.
      assert.deepStrictEqual(dirs.seen(), { files: [], remembers: false });
      assert.strictEqual(dirs.starts(), starts + 1);
      assert.strictEqual(dirs.read("Kept.md"), "kept");
      const versions = await vault.versions("Kept.md", 10);
      assert.strictEqual(versions.length, 1);
    });
  }

  it("reads only when the person's word for two-way sync is lost", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await vault.rest();
    fs.rmSync(path.join(dirs.dataDir, "two-way"));
    const again = await openOn(dirs);
    await again.wake();
    await synced(again);

    assert.strictEqual(again.status().mode, "read-only");
    assert.strictEqual(clientOf(dirs).vault()?.mode, "read-only");
  });

  it("drops the copy again when it stopped before the new download was whole", async () => {
    const { dirs } = await crashed(() => {
      // Stopped short with nothing lost: the copy can't be told from a damaged one.
    });

    dirs.script([{ text: "half", write: "Half.md" }]);
    const first = await openOn(dirs);
    await first.wake();
    await waitFor(() => {
      assert.ok(dirs.has("Half.md"));
    }, PATIENT);
    await first.rest();

    dirs.script([{ list: "seen.json" }, ...LEVEL]);
    const second = await openOn(dirs);
    await second.wake();
    await synced(second);

    assert.deepStrictEqual(dirs.seen(), { files: [], remembers: false });
  });

  it("stays paused", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    dirs.serverHolds([{ path: "Never seen.md" }]);
    await vault.resume();
    await vault.rest();
    const starts = dirs.starts();
    const again = await openOn(dirs);
    await again.wake();

    assert.strictEqual(again.status().sync.kind, "paused");
    assert.strictEqual(dirs.starts(), starts);
  });

  it("ends a client its last engine left running", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const stray = clientOf(dirs).startSync();
    const closed = once(stray, "close");
    await once(stray.stdout, "data");
    await openOn(dirs);
    await closed;

    assert.strictEqual(stray.signalCode, "SIGKILL");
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
      images: [],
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

  it("puts a page's images beside its note, once each", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);

    const image = {
      data: Buffer.from("a picture").toString("base64"),
      name: "0123456789abcdef.webp",
    };

    const page = { article: "![](images/0123456789abcdef.webp)", images: [image], tags: [] };
    await vault.save("Extension", { ...page, title: "One", url: "https://example.com/1" });
    await vault.save("Extension", { ...page, title: "Two", url: "https://example.com/2" });

    assert.strictEqual(dirs.read("Bookmarks/images/0123456789abcdef.webp"), "a picture");
  });

  it("fills a note that holds only its link, and leaves one that holds more", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);

    const link = {
      article: "",
      images: [],
      tags: [],
      title: "Soil",
      url: "https://example.com/soil",
    };

    const { path: saved } = await vault.save("Phone", link);
    const alone = dirs.read(saved);

    assert.deepStrictEqual(await vault.save("Extension", { ...link, article: "Text." }), {
      created: false,
      path: saved,
    });
    assert.strictEqual(dirs.read(saved), `${alone}\nText.\n`);

    await vault.save("Extension", { ...link, article: "Other text." });
    assert.strictEqual(dirs.read(saved), `${alone}\nText.\n`);
  });
});
