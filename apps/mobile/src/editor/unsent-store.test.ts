import { memoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createUnsentStore } from "./unsent-store.ts";

const typed = { baseBlocks: [], baseVersion: 2, blocks: [], title: "Plans" };

describe(createUnsentStore.name, () => {
  it("keeps a note's unsent typing by its item, and forgets every one at once", async () => {
    const storage = memoryKv();
    await storage.setItem("share:one", "{}");
    const store = createUnsentStore(storage);

    await store.write("a", typed);
    await store.write("b", typed);
    assert.deepStrictEqual(await store.read("a"), typed);
    await store.write("a", null);
    assert.strictEqual(await store.read("a"), null);

    await store.clear();
    assert.strictEqual(await store.read("b"), null);
    assert.strictEqual(await storage.getItem("share:one"), "{}");
  });

  it("reads nothing from a kept value it cannot parse", async () => {
    const storage = memoryKv();
    await storage.setItem("unsent:a", "not json");

    assert.strictEqual(await createUnsentStore(storage).read("a"), null);
  });
});
