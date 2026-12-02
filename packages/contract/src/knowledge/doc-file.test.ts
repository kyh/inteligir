import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  docExtension,
  docStem,
  isDocPath,
  isDotEntryPath,
  isOsLitterPath,
  wikiLinkName,
  wikiLinkPath,
} from "./doc-file.ts";

describe("what counts as a doc", () => {
  it("names every extension the index and the listing carry", () => {
    for (const path of ["a.md", "a.markdown", "a.mdx", "a.txt", "notes/README.TXT"]) {
      assert.strictEqual(isDocPath(path), true);
    }

    for (const path of ["a.png", "a", "assets/logo.svg", ".gitignore"]) {
      assert.strictEqual(isDocPath(path), false);
    }
  });
});

describe("what a listing hides", () => {
  it("hides every dot-entry at any depth", () => {
    for (const path of [".obsidian/app.json", "notes/.DS_Store", ".trash"]) {
      assert.strictEqual(isDotEntryPath(path), true);
    }
  });

  it("shows notes, folders, attachments and the user's own json, whatever its name", () => {
    for (const path of [
      "Welcome.md",
      "notes",
      "notes/annotations.json",
      "assets/logo.png",
      "Welcome.md.annotations.json",
      "notes/meeting.annotations.json",
    ]) {
      assert.strictEqual(isDotEntryPath(path), false);
    }
  });
});

describe("what an operating system leaves behind", () => {
  it("knows its litter at any depth, however its name is cased", () => {
    for (const path of [
      ".DS_Store",
      "assets/0123456789abcdef/.DS_Store",
      "assets/0123456789abcdef/._spec.pdf",
      "__MACOSX/notes/spec.pdf",
      "notes/Thumbs.db",
      "notes/thumbs.db",
      "notes/desktop.ini",
    ]) {
      assert.strictEqual(isOsLitterPath(path), true);
    }
  });

  it("leaves a person's own names alone", () => {
    for (const path of [
      ".env",
      "assets/.hidden.pdf",
      "Thumbs.db.md",
      "desktop.md",
      "macosx/a.md",
    ]) {
      assert.strictEqual(isOsLitterPath(path), false);
    }
  });
});

describe("the stem a title surface edits", () => {
  it("drops the doc extension, spelled as it is on disk", () => {
    assert.strictEqual(docStem("notes/daily/2026-08-16.md"), "2026-08-16");
    assert.strictEqual(docStem("notes/spec.markdown"), "spec");
    assert.strictEqual(docStem("page.mdx"), "page");
    assert.strictEqual(docStem("README.txt"), "README");
    assert.strictEqual(docStem("Notes.MD"), "Notes");
  });

  it("leaves a file that is not a doc its whole basename", () => {
    assert.strictEqual(docStem("assets/logo.png"), "logo.png");
    assert.strictEqual(docStem("Makefile"), "Makefile");
  });

  it("hands back the extension the stem has to be rejoined to", () => {
    assert.strictEqual(docExtension("notes/spec.markdown"), ".markdown");
    assert.strictEqual(docExtension("Notes.MD"), ".MD");
    assert.strictEqual(docExtension("assets/logo.png"), "");
    assert.strictEqual(
      `${docStem("notes/spec.markdown")}${docExtension("notes/spec.markdown")}`,
      "spec.markdown",
    );
  });
});

describe("the name a wiki link spells", () => {
  it("leaves off `.md` alone, in any case", () => {
    assert.strictEqual(wikiLinkName("notes/Plan.md"), "Plan");
    assert.strictEqual(wikiLinkName("Notes.MD"), "Notes");
    assert.strictEqual(wikiLinkPath("notes/Plan.md"), "notes/Plan");
  });

  it("keeps every other extension, doc or not", () => {
    assert.strictEqual(wikiLinkName("notes/todo.txt"), "todo.txt");
    assert.strictEqual(wikiLinkName("spec.markdown"), "spec.markdown");
    assert.strictEqual(wikiLinkName("assets/logo.png"), "logo.png");
    assert.strictEqual(wikiLinkPath("notes/todo.txt"), "notes/todo.txt");
  });
});
