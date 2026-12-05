import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BUSY, onePerTab, shootTab } from "./shoot-tab.ts";
import type { ShootDeps } from "./shoot-tab.ts";

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
]);

const TAB = { id: 7, title: "File over app", url: "https://example.test/essays", windowId: 1 };

const PICK = { height: 30, viewportWidth: 1280, width: 50, x: 10, y: 10 };

const shoots = (overrides: Partial<ShootDeps> = {}) =>
  ({
    area: async () => await Promise.resolve(PNG),
    full: async () => await Promise.resolve(PNG),
    pick: async () => await Promise.resolve({ kind: "picked", pick: PICK }),
    visible: async () => await Promise.resolve(PNG),
    ...overrides,
  }) satisfies ShootDeps;

describe("a tab's screenshot", () => {
  it("answers each kind's picture as a shot named after its page, telling which kind it was", async () => {
    for (const kind of ["visible", "full", "area"] as const) {
      assert.partialDeepStrictEqual(await shootTab(shoots(), TAB, kind), {
        kind: "shot",
        subject: { kind: "picture", source: kind, tabId: 7, title: "Screenshot of File over app" },
      });
    }
  });

  it("answers cancelled for an area the person let go, and refused for a page it can't reach", async () => {
    assert.deepStrictEqual(
      await shootTab(
        shoots({ pick: async () => await Promise.resolve({ kind: "cancelled" }) }),
        TAB,
        "area",
      ),
      { kind: "cancelled" },
    );
    assert.deepStrictEqual(
      await shootTab(
        shoots({ pick: async () => await Promise.resolve({ kind: "unavailable" }) }),
        TAB,
        "area",
      ),
      { kind: "refused" },
    );
  });

  it("answers refused for a tab that gave no picture, or bytes that are none", async () => {
    assert.deepStrictEqual(
      await shootTab(shoots({ full: async () => await Promise.resolve(null) }), TAB, "full"),
      { kind: "refused" },
    );
    assert.deepStrictEqual(
      await shootTab(
        shoots({ visible: async () => await Promise.resolve(new TextEncoder().encode("hello")) }),
        TAB,
        "visible",
      ),
      { kind: "refused" },
    );
  });
});

describe("one capture a tab", () => {
  it("answers busy to a second capture on a tab still capturing, and runs nothing for it", async () => {
    const first = deferred<string>();
    const running = onePerTab(TAB.id, async () => await first.promise);
    let ran = false;

    const second = await onePerTab(TAB.id, async () => {
      ran = true;

      return await Promise.resolve("second");
    });

    assert.strictEqual(second, BUSY);
    assert.strictEqual(ran, false);
    assert.strictEqual(
      await onePerTab(TAB.id + 1, async () => await Promise.resolve("other")),
      "other",
    );
    first.resolve("first");
    assert.strictEqual(await running, "first");
    assert.strictEqual(
      await onePerTab(TAB.id, async () => await Promise.resolve("third")),
      "third",
    );
  });

  it("frees the tab once a capture throws", async () => {
    await assert.rejects(
      onePerTab(TAB.id, async () => await Promise.reject(new Error("the tab closed"))),
    );
    assert.strictEqual(await onePerTab(TAB.id, async () => await Promise.resolve("next")), "next");
  });
});
