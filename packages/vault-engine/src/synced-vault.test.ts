import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import type { SyncMode } from "@repo/contract/rpc/vault-contract";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { clientOf, FAST, LEVEL, vaultDirs } from "./test-support/vault-dirs.test-utils.ts";
import type { VaultDirs } from "./test-support/vault-dirs.test-utils.ts";
import { openSyncedVault } from "./synced-vault.ts";
import type { SyncedVault } from "./synced-vault.ts";

const PATIENT = { interval: 10, timeout: 10_000 };

const opened: SyncedVault[] = [];

/** The vault on a disk, as the engine opens it: a second one stands for a machine started again. */
const openOn = async (dirs: VaultDirs) => {
  const vault = await openSyncedVault({
    client: clientOf(dirs),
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
    await assert.rejects(readOnly.create("A", "x"), /read-only/u);

    dirs.script([{ print: "Connecting..." }]);
    await readOnly.setMode("two-way");
    await assert.rejects(readOnly.create("A", "x"), /catching up/u);
    assert.ok(!dirs.has("A.md"));
  });

  it("lets one of two edits made from the same read through", async () => {
    const dirs = vaultDirs();
    dirs.script(LEVEL);
    const vault = await open(dirs);
    await synced(vault);
    const { version } = await vault.create("A", "one\ntwo\n");

    const answers = await Promise.allSettled([
      vault.edit("A.md", version, [{ newText: "1", oldText: "one" }]),
      vault.edit("A.md", version, [{ newText: "2", oldText: "two" }]),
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

  return { dirs, vault };
};

describe("files missing from the server's copy", () => {
  it("that Claude deleted stay deleted, and the copy is kept", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await vault.delete("Deleted by Claude.md");

    dirs.serverHolds([
      { path: "Kept.md" },
      { path: "Deleted by Claude.md" },
      { deleted: true, path: "Deleted on the phone.md" },
      { folder: true, path: "Empty folder" },
    ]);

    await vault.rest();
    await vault.wake();
    await synced(vault);

    assert.strictEqual(dirs.read("Kept.md"), "kept");
    assert.ok(!dirs.has("Deleted by Claude.md"));
    assert.ok(!dirs.has("Deleted on the phone.md"));
    assert.ok(dirs.has("Empty folder"));
    assert.ok(dirs.remembersServer());
  });

  it("that nobody deleted have the whole vault downloaded again before anything syncs", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await vault.rest();
    dirs.files.remove("Kept.md");
    dirs.serverHolds([{ path: "Kept.md" }, { path: "Deleted by Claude.md" }]);
    dirs.script([{ list: "seen.json" }, { text: "kept", write: "Kept.md" }, ...LEVEL]);
    await vault.wake();
    await synced(vault);

    assert.deepStrictEqual(dirs.seen(), { files: [], remembers: false });
    assert.strictEqual(dirs.read("Kept.md"), "kept");
  });

  it("still count as missing when Claude tried to delete them and was refused", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    dirs.files.remove("Kept.md");
    await assert.rejects(vault.delete("Kept.md"));
    await assert.rejects(vault.move("Kept.md", "Elsewhere.md"));
    await vault.rest();

    dirs.serverHolds([{ path: "Kept.md" }]);
    dirs.script([{ list: "seen.json" }, ...LEVEL]);
    await vault.wake();
    await synced(vault);

    assert.deepStrictEqual(dirs.seen(), { files: [], remembers: false });
  });
});

const TOO_MANY_DELETIONS = Array.from({ length: 21 }, (_, index) => ({
  print: `Deleting remote file Note ${String(index)}.md`,
}));

const paused = async (dirs: VaultDirs, vault: SyncedVault) => {
  dirs.script(TOO_MANY_DELETIONS);
  await vault.rest();
  await vault.wake();
  await waitFor(() => {
    assert.strictEqual(vault.status().sync.kind, "paused");
  }, PATIENT);
};

describe("a vault paused for deleting too much", () => {
  it("takes no change until it is downloaded again", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await paused(dirs, vault);
    await assert.rejects(vault.create("A", "x"), /paused/u);

    dirs.script([{ list: "seen.json" }, { text: "from Obsidian", write: "Kept.md" }, ...LEVEL]);
    await vault.downloadAgain();
    await synced(vault);

    assert.deepStrictEqual(dirs.seen(), { files: [], remembers: false });
    assert.strictEqual(dirs.read("Kept.md"), "from Obsidian");
    await vault.create("A", "x");
  });

  it("stays paused when the machine starts again", async () => {
    const { dirs, vault } = await vaultWithTwoNotes("two-way");
    await paused(dirs, vault);
    await vault.rest();
    const starts = dirs.starts();
    const again = await openOn(dirs);
    await again.wake();

    assert.strictEqual(again.status().sync.kind, "paused");
    assert.strictEqual(dirs.starts(), starts);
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

    const saved = await vault.save(page);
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
      await vault.save({ ...page, title: "Other", url: "https://example.com/soil?page=1" }),
      { created: false, path: saved.path },
    );

    const other = await vault.save({ ...page, url: "https://example.com/other" });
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
    await vault.save({ ...page, title: "One", url: "https://example.com/1" });
    await vault.save({ ...page, title: "Two", url: "https://example.com/2" });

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

    const { path: saved } = await vault.save(link);
    const alone = dirs.read(saved);

    assert.deepStrictEqual(await vault.save({ ...link, article: "Text." }), {
      created: false,
      path: saved,
    });
    assert.strictEqual(dirs.read(saved), `${alone}\nText.\n`);

    await vault.save({ ...link, article: "Other text." });
    assert.strictEqual(dirs.read(saved), `${alone}\nText.\n`);
  });
});
