import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { RefusalError } from "../refusal-error.ts";
import { vaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import { parseFolderPath, parseNotePath, parseVaultPath, resolveInVault } from "./note-path.ts";

describe("a path in the vault", () => {
  it("has one spelling", () => {
    assert.strictEqual(parseVaultPath("/Projects//Garden.md"), "Projects/Garden.md");
    assert.strictEqual(parseVaultPath("Cafe\u0301.md"), "Caf\u00E9.md");
    assert.strictEqual(parseFolderPath("/"), "");
    assert.strictEqual(parseFolderPath("Projects/"), "Projects");
  });

  it("never climbs out, or into a hidden folder", () => {
    for (const spelled of [
      "../secrets.md",
      "Projects/../../etc/passwd",
      ".obsidian/app.json",
      "Projects/.trash/x.md",
      ".",
    ]) {
      assert.throws(() => parseVaultPath(spelled), RefusalError, spelled);
    }
  });

  it("is a name every system Obsidian runs on can hold", () => {
    for (const spelled of ["a\\b.md", "What?.md", "a:b.md", "Trailing. ", "", "a\u0000.md"]) {
      assert.throws(() => parseVaultPath(spelled), RefusalError, spelled);
    }
  });

  it("names a note even when it leaves out the extension", () => {
    assert.strictEqual(parseNotePath("Garden"), "Garden.md");
    assert.strictEqual(parseNotePath("Plan v1.2"), "Plan v1.2.md");
    assert.strictEqual(parseNotePath("Map.canvas"), "Map.canvas");
  });

  it("is refused when a link on the disk leads out", () => {
    const { dataDir, root } = vaultDirs();
    fs.mkdirSync(path.join(dataDir, "outside"));
    fs.symlinkSync(path.join(dataDir, "outside"), path.join(root, "Link"));

    assert.throws(() => resolveInVault(root, "Link/new.md"), RefusalError);
    assert.strictEqual(resolveInVault(root, "New/note.md"), path.join(root, "New/note.md"));
  });
});
