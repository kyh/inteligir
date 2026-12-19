import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BodyBlock } from "../workspace/derive-item.ts";
import { fileSha } from "../workspace/file-sha.ts";
import { uploadBlob } from "../rpc/call-outcome.ts";
import { BlobMissingError, PayloadTooLargeError } from "../rpc/v1-errors.ts";
import { cellConformance } from "./cell-conformance.test-utils.ts";
import { createFakeCell } from "./fake-cell.test-utils.ts";

cellConformance(async (run) => {
  const { client, transport } = createFakeCell().device("laptop");
  await run({
    workspace: client.workspace,
    runDue: async () => {
      await Promise.resolve();
    },
    upload: async (bytes, mime) => {
      const sha = fileSha(bytes);
      await uploadBlob(transport, { bytes, mime, sha });

      return sha;
    },
  });
});

describe("the rows a suite seeds in the fake cell", () => {
  it("lands each without a call, and reads it back as the listing and items.get answer it", async () => {
    const cell = createFakeCell();
    const { workspace } = cell.device("laptop").client;
    const reading = cell.seed.folder("Reading");
    const id = cell.seed.item({ parentId: reading, title: "Plans" });
    const gone = cell.seed.item({ deletedAt: 1 });

    const page = await workspace.listing.page({ limit: 10, scope: { kind: "all" } });
    assert.deepStrictEqual(page.items, [cell.listed(id)]);
    assert.deepStrictEqual(await workspace.items.get({ id }), cell.held(id));
    const scopes = await workspace.listing.scopes();
    assert.strictEqual(scopes.containers.length, 1);
    assert.partialDeepStrictEqual(scopes, {
      deleted: 1,
      containers: [{ id: reading, items: 1, kind: "folder", title: "Reading" }],
    });
    assert.strictEqual(cell.held(gone).fields.deletedAt, 1);
    assert.deepStrictEqual(cell.calls, [
      "laptop workspace/listing/page",
      "laptop workspace/items/get",
      "laptop workspace/listing/scopes",
    ]);
  });

  it("refuses a live one at an address a live item holds, as no write could land it", () => {
    const cell = createFakeCell();
    const url = "https://example.com/held";
    cell.seed.item({ deletedAt: 1, kind: "link", url });
    const held = cell.seed.item({ kind: "link", url });

    assert.throws(() => cell.seed.item({ kind: "link", url: `${url}#top` }), {
      message: `a live item holds ${url}#top already`,
    });
    assert.strictEqual([...cell.items().keys()].length, 2);
    assert.strictEqual(cell.held(held).fields.deletedAt, null);
  });

  it("refuses one naming a file whose bytes never came up, as no write could land it", () => {
    const cell = createFakeCell();
    const sha = "a".repeat(64);

    const picture: BodyBlock = {
      block: { children: [{ text: "" }], id: "p", sha, type: "img" },
      section: "note",
    };

    assert.throws(() => cell.seed.item({}, [picture]), BlobMissingError);
    assert.throws(() => cell.seed.item({ coverSha: sha }), BlobMissingError);
    assert.strictEqual(cell.items().size, 0);
  });

  it("refuses one of a kind it holds nothing to be, as no write could land it", () => {
    const cell = createFakeCell();
    assert.throws(() => cell.seed.item({ kind: "link" }), PayloadTooLargeError);
    assert.throws(() => cell.seed.item({ kind: "list" }), PayloadTooLargeError);
    assert.throws(() => cell.seed.item({ kind: "pdf" }), PayloadTooLargeError);
    assert.strictEqual(cell.items().size, 0);
  });
});
