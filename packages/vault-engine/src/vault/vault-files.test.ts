import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { vaultDirs } from "../test-support/vault-dirs.test-utils.ts";
import { searchVault } from "./search.ts";

describe("editing a note", () => {
  it("replaces the passages it names and nothing else", () => {
    const { files, read, write } = vaultDirs();
    write("Garden.md", "# Garden\n\n- soil\n- seeds\n");

    const { version } = files.readText("Garden.md");

    const next = files.edit("Garden.md", version, [
      { newText: "- good soil", oldText: "- soil" },
      { newText: "- water\n", oldText: "" },
    ]);

    assert.strictEqual(read("Garden.md"), "# Garden\n\n- good soil\n- seeds\n- water\n");
    assert.strictEqual(files.readText("Garden.md").version, next);
  });

  it("takes the new text as it is, dollar signs included", () => {
    const { files, read, write } = vaultDirs();
    write("Costs.md", "Total: X\n");

    files.edit("Costs.md", files.readText("Costs.md").version, [
      { newText: "$& $1", oldText: "X" },
    ]);

    assert.strictEqual(read("Costs.md"), "Total: $& $1\n");
  });

  it("is refused once the note changed on another device, and leaves that change alone", () => {
    const { files, read, write } = vaultDirs();
    write("Garden.md", "soil\n");
    const { version } = files.readText("Garden.md");
    write("Garden.md", "soil and sand\n");

    assert.throws(
      () => files.edit("Garden.md", version, [{ newText: "clay", oldText: "soil" }]),
      /changed since you read it/u,
    );

    assert.strictEqual(read("Garden.md"), "soil and sand\n");
  });

  it("is refused when a passage is gone or is there twice, and changes nothing", () => {
    const { files, read, write } = vaultDirs();
    write("List.md", "one\ntwo\ntwo\n");
    const { version } = files.readText("List.md");

    for (const [oldText, why] of [
      ["three", /doesn't hold/u],
      ["two", /2 times/u],
    ] as const) {
      assert.throws(
        () =>
          files.edit("List.md", version, [
            { newText: "1", oldText: "one" },
            { newText: "x", oldText },
          ]),
        why,
      );
    }

    assert.strictEqual(read("List.md"), "one\ntwo\ntwo\n");
  });

  it("leaves no draft in the vault or beside it", () => {
    const { dataDir, files, root } = vaultDirs();
    files.create("A.md", "a");
    assert.throws(() => files.edit("A.md", "0000", [{ newText: "b", oldText: "a" }]));

    assert.deepStrictEqual(fs.readdirSync(root), ["A.md"]);
    assert.deepStrictEqual(fs.readdirSync(path.join(dataDir, "scratch")), []);
  });
});

describe("making and moving files", () => {
  it("refuses a name that is taken, whatever its case", () => {
    const { files, write } = vaultDirs();
    write("Projects/Garden.md", "soil");
    write("Projects/Shed.md", "wood");

    assert.throws(() => files.create("Projects/garden.md", ""), /already exists/u);
    assert.throws(() => files.move("Projects/Shed.md", "Projects/GARDEN.md"), /already exists/u);
    assert.throws(() => files.create("Projects", ""), /as a folder/u);
  });

  it("joins a folder that differs only in case, as a Mac would", () => {
    const { files, write } = vaultDirs();
    write("Projects/Garden.md", "soil");

    assert.strictEqual(files.create("projects/Shed.md", "").path, "Projects/Shed.md");
  });

  it("can change the case of a name", () => {
    const { files, has, write } = vaultDirs();
    write("garden.md", "soil");
    files.move("garden.md", "Garden.md");

    assert.ok(has("Garden.md"));
    assert.ok(!has("garden.md"));
  });

  it("reads text only", () => {
    const { files, root, write } = vaultDirs();
    write("photo.png", "x");
    fs.writeFileSync(path.join(root, "Broken.md"), Buffer.from([0xff, 0xfe, 0x00]));

    assert.throws(() => files.readText("photo.png"), /isn't a note/u);
    assert.throws(() => files.readText("Broken.md"), /isn't text/u);
    assert.throws(() => files.readText("None.md"), /no "None.md"/u);
  });
});

describe("search", () => {
  it("finds files that hold every word, by name or text, the best first", () => {
    const { files, write } = vaultDirs();
    write("Garden plans.md", "soil");
    write("Diary/Monday.md", "Worked on the garden.\nNo plans yet.");
    write("Diary/Tuesday.md", "Only the garden.");
    write(".obsidian/app.json", "garden plans");

    const all = searchVault(files, { folder: "", limit: 10, query: "GARDEN plans" });

    assert.deepStrictEqual(all, [
      { lines: [], path: "Garden plans.md" },
      { lines: ["Worked on the garden.", "No plans yet."], path: "Diary/Monday.md" },
    ]);

    assert.strictEqual(
      searchVault(files, { folder: "Diary", limit: 1, query: "garden" }).length,
      1,
    );
  });

  it("cuts a long line around the word", () => {
    const { files, write } = vaultDirs();
    write("Long.md", `${"a ".repeat(500)}needle${" b".repeat(500)}`);
    const [hit] = searchVault(files, { folder: "", limit: 1, query: "needle" });

    assert.match(hit?.lines[0] ?? "", /needle/u);
    assert.ok((hit?.lines[0]?.length ?? 0) <= 200);
  });
});
