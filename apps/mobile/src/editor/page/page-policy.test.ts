import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PAGE_POLICY } from "./page-policy.ts";

const directive = (name: string) =>
  PAGE_POLICY.split("; ")
    .find((entry) => entry.startsWith(`${name} `))
    ?.slice(name.length + 1);

describe("the note page's content policy", () => {
  it("opens no connection, since native's actions are the page's only way to the library", () => {
    assert.strictEqual(directive("connect-src"), "'none'");
    assert.strictEqual(directive("worker-src"), "'none'");
  });

  it("draws only its own scripts, and bytes the phone handed it", () => {
    assert.strictEqual(directive("default-src"), "'self'");
    assert.strictEqual(directive("script-src"), "'self'");
    assert.strictEqual(directive("img-src"), "'self' data: blob:");
    assert.strictEqual(directive("media-src"), "'self' blob:");
    assert.strictEqual(directive("font-src"), "'self' data:");
    assert.strictEqual(directive("frame-src"), "'self'");
    assert.strictEqual(directive("object-src"), "'none'");
    assert.strictEqual(directive("form-action"), "'none'");
  });
});
