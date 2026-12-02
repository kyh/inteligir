import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildResolver } from "./link-resolve.ts";

describe("resolveWiki — precedence", () => {
  it("exact path beats basename", () => {
    const r = buildResolver(["target.md", "wiki/target.md"]);
    assert.strictEqual(r.resolveWiki("wiki/target"), "wiki/target.md");
    assert.strictEqual(r.resolveWiki("target"), "target.md");
  });

  it("resolves bare names by basename anywhere in the folder", () => {
    const r = buildResolver(["deep/nested/note.md", "other.md"]);
    assert.strictEqual(r.resolveWiki("note"), "deep/nested/note.md");
  });

  it("breaks basename ambiguity toward the root, then lexicographically", () => {
    const r = buildResolver(["b/note.md", "a/deep/note.md", "a/note.md"]);
    assert.strictEqual(r.resolveWiki("note"), "a/note.md");
  });

  it("resolves path suffixes", () => {
    const r = buildResolver(["x/sub/note.md", "other/note.md"]);
    assert.strictEqual(r.resolveWiki("sub/note"), "x/sub/note.md");
  });

  it("falls back case-insensitively within each tier", () => {
    const r = buildResolver(["notes/Target Note.md"]);
    assert.strictEqual(r.resolveWiki("target note"), "notes/Target Note.md");
    assert.strictEqual(r.resolveWiki("notes/target note"), "notes/Target Note.md");
  });

  it("prefers a case-sensitive basename match over a case-insensitive one", () => {
    const r = buildResolver(["a/Note.md", "b/note.md"]);
    assert.strictEqual(r.resolveWiki("note"), "b/note.md");
    assert.strictEqual(r.resolveWiki("Note"), "a/Note.md");
  });

  it("requires explicit extensions for non-md files", () => {
    const r = buildResolver(["img/diagram.png", "notes/doc.txt"]);
    assert.strictEqual(r.resolveWiki("diagram.png"), "img/diagram.png");
    assert.strictEqual(r.resolveWiki("diagram"), null);
    assert.strictEqual(r.resolveWiki("doc.txt"), "notes/doc.txt");
    assert.strictEqual(r.resolveWiki("doc"), null);
  });

  it("accepts an explicit .md extension", () => {
    const r = buildResolver(["a/note.md"]);
    assert.strictEqual(r.resolveWiki("note.md"), "a/note.md");
  });

  it("returns null for unknown and root-escaping targets", () => {
    const r = buildResolver(["a/note.md"]);
    assert.strictEqual(r.resolveWiki("missing"), null);
    assert.strictEqual(r.resolveWiki("../outside"), null);
    assert.strictEqual(r.resolveWiki(""), null);
  });
});

describe("resolveWiki — alias tiers", () => {
  it("resolves an alias when every path tier misses", () => {
    const r = buildResolver(["notes/retrospective.md"], [["Retro", "notes/retrospective.md"]]);
    assert.strictEqual(r.resolveWiki("Retro"), "notes/retrospective.md");
  });

  it("a real filename always beats an alias — exact, basename, and suffix", () => {
    const r = buildResolver(
      ["retro.md", "a/sub/plan.md", "owner.md"],
      [
        ["retro", "owner.md"],
        ["sub/plan", "owner.md"],
      ],
    );

    assert.strictEqual(r.resolveWiki("retro"), "retro.md");
    assert.strictEqual(r.resolveWiki("sub/plan"), "a/sub/plan.md");
  });

  it("case-sensitive alias beats case-insensitive alias", () => {
    const r = buildResolver(
      ["a.md", "b.md"],
      [
        ["Retro", "a.md"],
        ["retro", "b.md"],
      ],
    );

    assert.strictEqual(r.resolveWiki("Retro"), "a.md");
    assert.strictEqual(r.resolveWiki("retro"), "b.md");
    assert.strictEqual(r.resolveWiki("RETRO"), "a.md");
  });

  it("aliases may contain a slash (reached from the slashed branch)", () => {
    const r = buildResolver(["deep/owner.md"], [["projects/big one", "deep/owner.md"]]);
    assert.strictEqual(r.resolveWiki("projects/big one"), "deep/owner.md");
  });

  it("collisions break deterministically (pickBest), independent of insertion order", () => {
    const entries: (readonly [string, string])[] = [
      ["shared", "z/deep/nested.md"],
      ["shared", "b/note.md"],
      ["shared", "a-longer-name.md"],
      ["shared", "a.md"],
    ];

    const paths = ["z/deep/nested.md", "b/note.md", "a-longer-name.md", "a.md"];

    for (let i = 0; i < entries.length; i += 1) {
      const rotatedEntries = [...entries.slice(i), ...entries.slice(0, i)];
      const rotatedPaths = [...paths.slice(i), ...paths.slice(0, i)];
      const r = buildResolver(rotatedPaths, rotatedEntries);
      assert.strictEqual(r.resolveWiki("shared"), "a.md");
    }
  });

  it("blank aliases and blank owners are ignored", () => {
    const r = buildResolver(
      ["a.md"],
      [
        ["  ", "a.md"],
        ["ok", ""],
        ["real", "a.md"],
      ],
    );

    assert.strictEqual(r.resolveWiki("real"), "a.md");
    assert.strictEqual(r.resolveWiki("ok"), null);
    assert.strictEqual(r.resolveWiki("  "), null);
  });

  it("aliases are wiki-only — resolveMd never consults them", () => {
    const r = buildResolver(["owner.md"], [["Retro", "owner.md"]]);
    assert.strictEqual(r.resolveMd("Retro", "somewhere.md"), null);
  });
});

describe("resolveMd", () => {
  const r = buildResolver(["a/b.md", "a/c.md", "x.md", "docs/guide.md", "a/img.png"]);

  it("resolves relative to the linking doc's directory", () => {
    assert.strictEqual(r.resolveMd("c.md", "a/b.md"), "a/c.md");
    assert.strictEqual(r.resolveMd("./c.md", "a/b.md"), "a/c.md");
    assert.strictEqual(r.resolveMd("../x.md", "a/b.md"), "x.md");
    assert.strictEqual(r.resolveMd("img.png", "a/b.md"), "a/img.png");
  });

  it("falls back to root-relative", () => {
    assert.strictEqual(r.resolveMd("docs/guide.md", "a/b.md"), "docs/guide.md");
  });

  it("tries .md for extension-less urls", () => {
    assert.strictEqual(r.resolveMd("c", "a/b.md"), "a/c.md");
  });

  it("is case-insensitive as a fallback", () => {
    assert.strictEqual(r.resolveMd("C.MD", "a/b.md"), "a/c.md");
  });

  it("returns null for escapes and misses", () => {
    assert.strictEqual(r.resolveMd("../../etc/passwd", "a/b.md"), null);
    assert.strictEqual(r.resolveMd("nope.md", "a/b.md"), null);
  });
});
