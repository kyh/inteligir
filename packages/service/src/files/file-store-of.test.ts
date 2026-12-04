import path from "node:path";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fileStoreModeOf, NO_FILE_STORE } from "./file-store-of.ts";

describe("the store a deployment keeps files in", () => {
  const folder = { BLOB_READ_WRITE_TOKEN: undefined, FILE_STORE_DIR: ".data/files" };

  it("is Blob wherever its key is set", () => {
    const keyed = { ...folder, BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_x" };

    for (const onVercel of [true, false]) {
      assert.deepStrictEqual(fileStoreModeOf(keyed, onVercel), {
        kind: "blob",
        token: "vercel_blob_rw_x",
      });
    }
  });

  it("is a folder off Vercel, and nowhere on it, where a folder is one instance's", () => {
    assert.deepStrictEqual(fileStoreModeOf(folder, false), {
      dir: path.resolve(".data/files"),
      kind: "disk",
    });
    assert.deepStrictEqual(fileStoreModeOf(folder, true), { kind: "off" });
  });

  it("lists no folder where there is no store, and refuses every byte", async () => {
    assert.deepStrictEqual(await NO_FILE_STORE.folders("files/"), []);
    await assert.rejects(NO_FILE_STORE.put("files/a", new Uint8Array(), "image/png"), {
      message: /keeps no files/u,
    });
    await assert.rejects(NO_FILE_STORE.removePrefix("files/a/", Date.now()), {
      message: /keeps no files/u,
    });
  });
});
