import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shippedFiles, sourceOf, workspaces } from "./repo.ts";

const CHROME = ["@repo/editor", "@repo/ui", "@repo/web"] as const;

const LOOKS: readonly { name: string; pattern: RegExp }[] = [
  { name: "a size outside the type roles", pattern: /\btext-(?:xs|sm|base|lg|[2-9]?xl)\b/u },
  {
    name: "a weight outside normal, semibold and bold",
    pattern: /\bfont-(?:thin|light|medium|black)\b/u,
  },
  { name: "letter-spacing", pattern: /\btracking-\w+/u },
  { name: "uppercase", pattern: /\buppercase\b/u },
  { name: "an opacity step of a text color", pattern: /\btext-(?:muted-)?foreground\/\d+/u },
];

const breaches = () =>
  workspaces()
    .filter((workspace) => CHROME.some((name) => name === workspace.name))
    .flatMap((workspace) => shippedFiles(workspace))
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) =>
      sourceOf(file)
        .split("\n")
        .flatMap((line, index) =>
          LOOKS.flatMap((look) =>
            look.pattern.test(line) ? [`${file}:${String(index + 1)} ${look.name}`] : [],
          ),
        ),
    );

describe("the chrome's type", () => {
  it("draws text in Fluid's roles, weights and two colors (packages/ui/AGENTS.md § Components)", () => {
    assert.deepStrictEqual(breaches(), []);
  });
});
