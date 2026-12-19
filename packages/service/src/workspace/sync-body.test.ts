import { randomUUID } from "node:crypto";

import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { fileSearch } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import {
  applyToDoc,
  bodyOfDoc,
  layBlocksOnDoc,
  updateSince,
  vectorOfDoc,
} from "@repo/editor/headless/body/body-doc";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signUpUser } from "../test-support/auth-requests.test-utils.ts";
import {
  EMPTY_UPDATE,
  EMPTY_VECTOR,
  openBody,
  typeBody,
} from "../test-support/body-sync.test-utils.ts";
import { pageHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";
import { personalWorkspace, seedBlob } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const SAVED_AT = 1_700_000_000_000;
const SHA = "b".repeat(64);

const line = (text: string) =>
  ({ block: paragraph(randomUUID(), text), section: "note" }) satisfies BodyBlock;

const noteOf = (blocks: readonly BodyBlock[]) => ({
  blocks: [...blocks],
  id: mintWorkspaceId(Date.now()),
  parentId: null,
  savedAt: SAVED_AT,
  title: "Plans",
});

const codeOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return error.code;
    }

    throw error;
  }

  throw new Error("the call landed what the test expected it to refuse");
};

const searchTextOf = async (accountId: string, id: string) => {
  const [row] = await db
    .select({ text: fileSearch.text })
    .from(fileSearch)
    .where(and(eq(fileSearch.accountId, accountId), eq(fileSearch.fileId, id)));

  return row?.text;
};

dbSuite("a note's body synced as one shared document", () => {
  it("lands typing on the file, stamping it for every device and search to see", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const first = line("First.");
    const made = noteOf([first]);
    await workspace.files.create(made);
    const { head } = await workspace.changes({});
    const blocks = [first, line("Second.")];

    assert.partialDeepStrictEqual(await typeBody(workspace.files, made.id, blocks), {
      kind: "synced",
    });
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks,
      seq: head + 1,
    });
    assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
      moved: { files: [{ id: made.id, seq: head + 1 }] },
    });
    assert.strictEqual(await searchTextOf(accountId, made.id), "First.\nSecond.");
  });

  it("merges two devices typing over the same opening, losing neither", async () => {
    const { workspace } = await personalWorkspace();
    const shared = line("Shared.");
    const made = noteOf([shared]);
    await workspace.files.create(made);
    const phone = await openBody(workspace.files, made.id);
    const mac = await openBody(workspace.files, made.id);
    assert.ok(phone !== null && mac !== null);
    const fromPhone = line("From the phone.");
    const fromMac = line("From the Mac.");
    layBlocksOnDoc(phone.doc, [shared, fromPhone]);
    layBlocksOnDoc(mac.doc, [fromMac, shared]);

    for (const device of [phone, mac]) {
      await workspace.files.syncBody({
        id: made.id,
        update: base64FromBytes(updateSince(device.doc, device.vector)),
        vector: base64FromBytes(vectorOfDoc(device.doc)),
      });
    }

    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: [fromMac, shared, fromPhone],
    });
  });

  it("lays the agent's edit onto the document, so a device opened before it hears it", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Draft.")]);
    await workspace.files.create(made);
    const device = await openBody(workspace.files, made.id);
    assert.ok(device !== null);
    await workspace.files.edit({
      edits: [{ newText: "The agent's draft.", oldText: "Draft." }],
      id: made.id,
    });
    const { blocks: edited } = await workspace.files.get({ id: made.id });

    const heard = await workspace.files.syncBody({
      id: made.id,
      update: EMPTY_UPDATE,
      vector: base64FromBytes(vectorOfDoc(device.doc)),
    });

    assert.ok(heard.kind === "synced");
    applyToDoc(device.doc, bytesFromBase64(heard.update));

    assert.deepStrictEqual(bodyOfDoc(device.doc).blocks, edited);
  });

  it("refuses a body past the cap, keeping the one it holds", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Small.")]);
    await workspace.files.create(made);
    const blocks = Array.from({ length: 3 }, () => line("a".repeat(400_000)));

    assert.partialDeepStrictEqual(await typeBody(workspace.files, made.id, blocks), {
      kind: "full",
    });
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: made.blocks,
    });
  });

  it("answers a note in Deleted deleted, and one the workspace never held not found", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Gone soon.")]);
    await workspace.files.create(made);
    await workspace.files.delete({ ids: [made.id] });

    assert.deepStrictEqual(
      await workspace.files.syncBody({ id: made.id, update: EMPTY_UPDATE, vector: EMPTY_VECTOR }),
      { kind: "deleted" },
    );
    assert.strictEqual(
      await codeOf(
        workspace.files.syncBody({
          id: mintWorkspaceId(Date.now()),
          update: EMPTY_UPDATE,
          vector: EMPTY_VECTOR,
        }),
      ),
      "NOT_FOUND",
    );
  });

  it("refuses typing naming a file the workspace does not hold, and lands it once it does", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("A picture follows.")]);
    await workspace.files.create(made);

    const picture: BodyBlock = {
      block: { children: [{ text: "" }], id: "img1", sha: SHA, type: "img" },
      section: "note",
    };

    const blocks = [...made.blocks, picture];

    assert.partialDeepStrictEqual(await typeBody(workspace.files, made.id, blocks), {
      kind: "file-missing",
    });
    await seedBlob(accountId, SHA);
    assert.partialDeepStrictEqual(await typeBody(workspace.files, made.id, blocks), {
      kind: "synced",
    });
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), { blocks });
  });

  it("syncs through /v1/rpc as a tab does", async () => {
    const { cookie } = await signUpUser("body-sync@example.test");
    const tab = v1Link(pageHeaders(cookie));
    const made = noteOf([line("Over the wire.")]);
    await tab.workspace.files.create(made);
    const blocks = [...made.blocks, line("Typed over it.")];

    assert.partialDeepStrictEqual(await typeBody(tab.workspace.files, made.id, blocks), {
      kind: "synced",
    });
    assert.partialDeepStrictEqual(await tab.workspace.files.get({ id: made.id }), { blocks });
  });
});
