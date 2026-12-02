import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cn, TYPE_ROLES } from "./cn.ts";

const CSS = path.resolve(import.meta.dirname, "../styles/globals.css");

describe("the type-scale utilities", () => {
  it("are the roles the sheet declares", () => {
    const source = fs.readFileSync(CSS, "utf-8");

    const declared = [...source.matchAll(/--text-(?<role>\w+):\s*\d+px;/gu)].map(
      (match) => match.groups?.role,
    );

    assert.deepStrictEqual(new Set(declared), new Set(TYPE_ROLES));
  });

  it("survive a merge beside a text colour", () => {
    for (const role of TYPE_ROLES) {
      assert.strictEqual(
        cn(`text-${role}`, "text-muted-foreground"),
        `text-${role} text-muted-foreground`,
        role,
      );
    }

    assert.strictEqual(cn("text-caption", "text-title"), "text-title");
  });
});
