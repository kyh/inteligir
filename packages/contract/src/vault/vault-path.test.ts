import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isTextPath,
  isVaultPath,
  parseFolderPath,
  parseNotePath,
  parseVaultPath,
  VaultPathError,
} from "./vault-path.ts";

describe("a path in the vault", () => {
  it("has one spelling", () => {
    assert.strictEqual(parseVaultPath("/Projects//Garden.md"), "Projects/Garden.md");
    assert.strictEqual(parseVaultPath("Cafe\u0301.md"), "Caf\u00E9.md");
    assert.strictEqual(parseFolderPath("/"), "");
    assert.strictEqual(parseFolderPath("Projects/"), "Projects");
    assert.ok(isVaultPath("Projects/Garden.md"));
    assert.ok(!isVaultPath("/Projects/Garden.md"));
  });

  it("never climbs out, or into a hidden folder", () => {
    for (const spelled of [
      "../secrets.md",
      "Projects/../../etc/passwd",
      ".obsidian/app.json",
      "Projects/.trash/x.md",
      ".",
    ]) {
      assert.throws(() => parseVaultPath(spelled), VaultPathError, spelled);
      assert.ok(!isVaultPath(spelled), spelled);
    }
  });

  it("is a name every system Obsidian runs on can hold", () => {
    for (const spelled of ["a\\b.md", "What?.md", "a:b.md", "Trailing. ", "", "a\u0000.md"]) {
      assert.throws(() => parseVaultPath(spelled), VaultPathError, spelled);
    }
  });

  it("names a note even when it leaves out the extension", () => {
    assert.strictEqual(parseNotePath("Garden"), "Garden.md");
    assert.strictEqual(parseNotePath("Plan v1.2"), "Plan v1.2.md");
    assert.strictEqual(parseNotePath("Map.canvas"), "Map.canvas");
  });

  it("is text by its extension alone", () => {
    assert.ok(isTextPath("Projects/Garden.MD"));
    assert.ok(!isTextPath("photo.png"));
    assert.ok(!isTextPath("Notes.md/photo"));
  });
});
