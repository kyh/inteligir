import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildResolver, wikiNameKeys } from "./link-resolve.ts";
import { basenamePath, extnamePath, normalizePath } from "@repo/contract/knowledge/folder-path";
import { mulberry32, pick } from "@repo/contract/test-support/seeded-random.test-utils";

const pickBest = (candidates: readonly string[]) => {
  if (candidates.length === 0) {
    return null;
  }

  let best: string | null = null;
  let bestSegments = Number.POSITIVE_INFINITY;

  for (const path of candidates) {
    const segments = path.split("/").length;

    if (
      best === null ||
      segments < bestSegments ||
      (segments === bestSegments &&
        (path.length < best.length || (path.length === best.length && path < best)))
    ) {
      best = path;
      bestSegments = segments;
    }
  }

  return best;
};

const nameMatches = (p: string, name: string) => {
  const base = basenamePath(p);

  if (base === name) {
    return true;
  }

  return extnamePath(base).toLowerCase() === ".md" && base.slice(0, -3) === name;
};

const oracleResolveWiki = (all: readonly string[], target: string) => {
  const clean = normalizePath(target);

  if (clean === "" || clean.startsWith("..")) {
    return null;
  }

  for (const candidate of [clean, `${clean}.md`]) {
    if (all.includes(candidate)) {
      return candidate;
    }

    const lower = candidate.toLowerCase();
    const ci = pickBest(all.filter((p) => p.toLowerCase() === lower));

    if (ci !== null) {
      return ci;
    }
  }

  if (!clean.includes("/")) {
    const cs = pickBest(all.filter((p) => nameMatches(p, clean)));

    if (cs !== null) {
      return cs;
    }

    const lower = clean.toLowerCase();

    return pickBest(all.filter((p) => nameMatches(p.toLowerCase(), lower)));
  }

  const suffixes = [`/${clean}`, `/${clean}.md`];
  const cs = pickBest(all.filter((p) => suffixes.some((s) => p.endsWith(s))));

  if (cs !== null) {
    return cs;
  }

  const lowerSuffixes = suffixes.map((s) => s.toLowerCase());

  return pickBest(all.filter((p) => lowerSuffixes.some((s) => p.toLowerCase().endsWith(s))));
};

const buildSyntheticFolder = (rand: () => number, count: number) => {
  const dirs = ["", "notes", "wiki", "projects/alpha", "projects/beta", "Deep/Nested/Dir", "sub"];
  const stems = ["note", "Note", "roadmap", "digest", "Plan", "tasks", "readme", "Ideas"];
  const exts = [".md", ".md", ".md", ".png", ".txt"];
  const seen = new Set<string>();
  const paths: string[] = [];

  while (paths.length < count) {
    const dir = pick(rand, dirs);
    const stem = `${pick(rand, stems)}${Math.floor(rand() * 400)}`;
    const ext = pick(rand, exts);
    const path = dir === "" ? `${stem}${ext}` : `${dir}/${stem}${ext}`;

    if (seen.has(path)) {
      continue;
    }

    seen.add(path);
    paths.push(path);
  }

  return paths;
};

const caseMangle = (rand: () => number, s: string) => {
  if (rand() < 0.5) {
    return s.toLowerCase();
  }

  if (rand() < 0.5) {
    return s.toUpperCase();
  }

  return s;
};

describe("link-resolve — bucket Tier 3 equals the full-scan oracle", () => {
  it("matches on 1,000 path-style targets over 5,000 synthetic paths", { timeout: 20_000 }, () => {
    const rand = mulberry32(0xc0_ff_ee);
    const paths = buildSyntheticFolder(rand, 5000);
    const resolver = buildResolver(paths);

    for (let i = 0; i < 1000; i += 1) {
      const source = pick(rand, paths);
      const segments = source.split("/");
      const take = Math.min(segments.length, 1 + Math.floor(rand() * 3));
      let target = segments.slice(segments.length - take).join("/");

      if (target.endsWith(".md") && rand() < 0.5) {
        target = target.slice(0, -3);
      }

      if (rand() < 0.4) {
        target = caseMangle(rand, target);
      }

      if (rand() < 0.1) {
        target = `missing-dir/${target}`;
      }

      assert.strictEqual(
        resolver.resolveWiki(target),
        oracleResolveWiki(paths, target),
        `target: ${JSON.stringify(target)}`,
      );
    }
  });

  it("matches on handcrafted Tier-3 edge shapes", () => {
    const paths = [
      "a/sub/note.md",
      "b/sub/note.md",
      "c/deep/sub/note.md",
      "x/Sub/Note.md",
      "y/sub/note.png",
      "z/sub/note.md.md",
      "sub/note.md",
    ];

    const resolver = buildResolver(paths);

    const targets = [
      "sub/note",
      "sub/note.md",
      "Sub/Note",
      "SUB/NOTE.MD",
      "sub/note.png",
      "sub/note.md.md",
      "deep/sub/note",
      "nope/note",
      "sub/missing",
    ];

    for (const target of targets) {
      assert.strictEqual(
        resolver.resolveWiki(target),
        oracleResolveWiki(paths, target),
        `target: ${JSON.stringify(target)}`,
      );
    }
  });
});

describe("link-resolve — a bare name answers to exactly the paths filed under its key", () => {
  it("over synthetic paths and every edge shape of a name", () => {
    const rand = mulberry32(0xba_5e);

    const paths = [
      ...buildSyntheticFolder(rand, 300),
      "note",
      "Note.MD",
      "z/sub/note.md.md",
      "y/sub/note.png",
      "dotted.name.md",
    ];

    const names = [
      ...paths.slice(0, 100).flatMap((path) => wikiNameKeys(path)),
      "note",
      "note.md",
      "NOTE.MD",
      "note.md.md",
      "note.png",
      "dotted.name",
      "missing",
    ].map((name) => caseMangle(rand, name));

    for (const name of names) {
      for (const path of paths) {
        const filed = wikiNameKeys(path).some((key) => key.toLowerCase() === name.toLowerCase());
        assert.strictEqual(
          buildResolver([path]).resolveWiki(name),
          filed ? path : null,
          `name ${JSON.stringify(name)}, path ${JSON.stringify(path)}`,
        );
      }
    }
  });
});
