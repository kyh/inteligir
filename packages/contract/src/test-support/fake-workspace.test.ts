import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BodyBlock } from "../workspace/derive-file.ts";
import { fileSha } from "../workspace/file-sha.ts";
import { uploadBlob } from "../rpc/call-outcome.ts";
import { BlobMissingError, PayloadTooLargeError } from "../rpc/v1-errors.ts";
import { workspaceConformance } from "./workspace-conformance.test-utils.ts";
import { createFakeWorkspace } from "./fake-workspace.test-utils.ts";

workspaceConformance(async (run) => {
  const { client, transport } = createFakeWorkspace().device("laptop");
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

describe("the rows a suite seeds in the fake workspace", () => {
  it("lands each without a call, and reads it back as the listing and files.get answer it", async () => {
    const fake = createFakeWorkspace();
    const { workspace } = fake.device("laptop").client;
    const reading = fake.seed.folder("Reading");
    const id = fake.seed.file({ parentId: reading, title: "Plans" });
    const gone = fake.seed.file({ deletedAt: 1 });

    const page = await workspace.listing.page({ limit: 10, scope: { kind: "all" } });
    assert.deepStrictEqual(page.files, [fake.listed(id)]);
    assert.deepStrictEqual(await workspace.files.get({ id }), fake.held(id));
    const scopes = await workspace.listing.scopes();
    assert.strictEqual(scopes.folders.length, 1);
    assert.partialDeepStrictEqual(scopes, {
      deleted: 1,
      folders: [{ id: reading, files: 1, title: "Reading" }],
    });
    assert.strictEqual(fake.held(gone).fields.deletedAt, 1);
    assert.deepStrictEqual(fake.calls, [
      "laptop workspace/listing/page",
      "laptop workspace/files/get",
      "laptop workspace/listing/scopes",
    ]);
  });

  it("refuses a live one at an address a live file holds, as no write could make it", () => {
    const fake = createFakeWorkspace();
    const url = "https://example.com/held";
    fake.seed.file({ deletedAt: 1, kind: "url", url });
    const held = fake.seed.file({ kind: "url", url });

    assert.throws(() => fake.seed.file({ kind: "url", url: `${url}#top` }), {
      message: `a live file holds ${url}#top already`,
    });
    assert.strictEqual([...fake.files().keys()].length, 2);
    assert.strictEqual(fake.held(held).fields.deletedAt, null);
  });

  it("refuses one naming a file whose bytes never came up, as no write could make it", () => {
    const fake = createFakeWorkspace();
    const sha = "a".repeat(64);

    const picture: BodyBlock = {
      block: { children: [{ text: "" }], id: "p", sha, type: "img" },
      section: "note",
    };

    assert.throws(() => fake.seed.file({}, [picture]), BlobMissingError);
    assert.throws(() => fake.seed.file({ coverSha: sha }), BlobMissingError);
    assert.strictEqual(fake.files().size, 0);
  });

  it("refuses one of a kind it holds nothing to be, as no write could make it", () => {
    const fake = createFakeWorkspace();
    assert.throws(() => fake.seed.file({ kind: "url" }), PayloadTooLargeError);
    assert.throws(() => fake.seed.file({ kind: "image" }), PayloadTooLargeError);
    assert.throws(() => fake.seed.file({ kind: "pdf" }), PayloadTooLargeError);
    assert.strictEqual(fake.files().size, 0);
  });
});
