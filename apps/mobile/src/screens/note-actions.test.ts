import { createHash } from "node:crypto";
import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import {
  BODY_DOCS,
  docOfState,
  layBlocksOnDoc,
  stateOfDoc,
  updateSince,
  vectorOfDoc,
} from "@repo/editor/headless/body/body-doc";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import type { FakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import { composeRuntime } from "../runtime/compose-runtime.ts";
import { fakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import { memoryFolder } from "../test-support/memory-folder.test-utils.ts";
import { memoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import { noteActions } from "./note-actions.ts";

const syncedSchema = z.object({ update: z.string(), vector: z.string() });

const NOTE = "0190a000-0000-7000-8000-0000000000a1";
const OTHER = "0190a000-0000-7000-8000-0000000000a2";
const PICTURE = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);

const idSource = () => {
  let next = 0;

  return () => {
    next += 1;

    return `0190a000-0000-7000-8000-${next.toString(16).padStart(12, "0")}`;
  };
};

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const overTheWire = async (answer: Promise<unknown>) => {
  const text = JSON.stringify(await answer);

  return z.json().parse(JSON.parse(text));
};

const pageOver = async (fake: FakeWorkspace, { changedBytes = false } = {}) => {
  const network = fake.device("phone");

  const runtime = composeRuntime({
    auth: fakePhoneAuth().auth,
    build: { platform: "mobile", version: "1.0.0" },
    cloudUrl: "https://workspace.test",
    fetch: async (request) => await network.transport.fetch(request),
    folder: memoryFolder(),
    forgetNotes: async () => {
      await Promise.resolve();
    },
    measurePicture: async () => await Promise.resolve(null),
    newBlockId: idSource(),
    newId: idSource(),
    sha256Hex: async (bytes) =>
      await Promise.resolve(changedBytes ? sha256(Uint8Array.of(0)) : sha256(bytes)),
    storage: memoryKv(),
  });

  await runtime.start();
  await runtime.login.login({ code: "123456", email: "ada@example.com" });
  const session = runtime.session.get();

  if (session.kind !== "signed-in") {
    throw new Error(`the phone is ${session.kind}`);
  }

  const opened: string[] = [];

  const actions = noteActions({
    fileId: NOTE,
    workspace: session.workspace,
    openFile: (fileId) => {
      opened.push(fileId);
    },
    queryClient: runtime.queryClient,
  });

  return { actions, network, opened };
};

const noteFiled = async (fake: FakeWorkspace, parentId: string | null) => {
  await fake.device("mac").client.workspace.files.create({
    blocks: [{ block: paragraph("p1", "first"), section: "note" }],
    parentId,
    id: NOTE,
    opId: "0190a000-0000-7000-8000-0000000000b1",
    savedAt: 1_700_000_000_000,
    title: "Plans",
  });
};

describe("the note page's actions, as the page receives them", () => {
  it("answers a file's blocks, and none for a file the workspace holds none of", async () => {
    const fake = createFakeWorkspace();
    await noteFiled(fake, null);
    const { actions } = await pageOver(fake);

    assert.deepStrictEqual(await overTheWire(actions.readFile(NOTE)), [paragraph("p1", "first")]);
    assert.strictEqual(await overTheWire(actions.readFile(OTHER)), null);
  });

  it("answers the blocks it last read while there is no connection, and refuses one it never read", async () => {
    const fake = createFakeWorkspace();
    await noteFiled(fake, null);
    const { actions, network } = await pageOver(fake);
    await actions.readFile(NOTE);
    await actions.linkTargets();
    network.setOffline(true);

    assert.deepStrictEqual(await overTheWire(actions.readFile(NOTE)), [paragraph("p1", "first")]);
    assert.deepStrictEqual(await overTheWire(actions.linkTargets()), {
      folders: [],
      targets: [{ id: NOTE, parentId: null, title: "Plans" }],
    });
    await assert.rejects(actions.readFile(OTHER), Error);
  });

  it("syncs the open note's body in base64, saving typing, and says a file never held is missing", async () => {
    const fake = createFakeWorkspace({ docs: BODY_DOCS });
    await noteFiled(fake, null);
    const { actions } = await pageOver(fake);
    const empty = docOfState(null);

    const opened = syncedSchema.parse(
      await overTheWire(
        actions.syncNote(
          NOTE,
          base64FromBytes(stateOfDoc(empty)),
          base64FromBytes(vectorOfDoc(empty)),
        ),
      ),
    );

    const doc = docOfState(bytesFromBase64(opened.update));
    const typed: BodyBlock[] = [{ block: paragraph("p1", "typed"), section: "note" }];
    layBlocksOnDoc(doc, typed);

    assert.partialDeepStrictEqual(
      await overTheWire(
        actions.syncNote(
          NOTE,
          base64FromBytes(updateSince(doc, bytesFromBase64(opened.vector))),
          base64FromBytes(vectorOfDoc(doc)),
        ),
      ),
      { kind: "synced" },
    );
    assert.deepStrictEqual(fake.file(NOTE)?.blocks, typed);
    assert.deepStrictEqual(
      await overTheWire(actions.syncNote(OTHER, opened.update, opened.vector)),
      { kind: "missing" },
    );
  });

  it("names every file a link can, by its id and the title it goes by", async () => {
    const fake = createFakeWorkspace();
    await noteFiled(fake, null);
    const { actions } = await pageOver(fake);

    assert.deepStrictEqual(await overTheWire(actions.linkTargets()), {
      folders: [],
      targets: [{ id: NOTE, parentId: null, title: "Plans" }],
    });
  });

  it("sends a pasted file's base64 up as its bytes, and hands them back as they went", async () => {
    const fake = createFakeWorkspace();
    const { actions, network } = await pageOver(fake);
    const file = { base64: base64FromBytes(PICTURE), mediaType: "image/png" };

    const kept = await overTheWire(actions.keepBlob(file));

    assert.deepStrictEqual(kept, { sha: sha256(PICTURE) });
    assert.deepStrictEqual(fake.uploads, [sha256(PICTURE)]);
    network.setOffline(true);
    assert.deepStrictEqual(await overTheWire(actions.readBlob(sha256(PICTURE))), file);
  });

  it("reads a file another device sent once, and answers none for one nobody holds", async () => {
    const fake = createFakeWorkspace();
    const mac = await pageOver(fake);
    const file = { base64: base64FromBytes(PICTURE), mediaType: "image/png" };
    await mac.actions.keepBlob(file);
    const { actions } = await pageOver(fake);

    assert.deepStrictEqual(await overTheWire(actions.readBlob(sha256(PICTURE))), file);
    assert.strictEqual(await overTheWire(actions.readBlob(sha256(Uint8Array.of(9)))), null);
  });

  it("refuses a file the cloud did not take with the words why", async () => {
    const refusing = await pageOver(createFakeWorkspace(), { changedBytes: true });
    const file = { base64: base64FromBytes(PICTURE), mediaType: "image/png" };

    await assert.rejects(
      refusing.actions.keepBlob(file),
      new Error("This file changed on this device before it was sent."),
    );

    const offline = await pageOver(createFakeWorkspace());
    offline.network.setOffline(true);
    await assert.rejects(offline.actions.keepBlob(file), new Error("the file was not sent: wait"));
  });

  it("makes a note the editor moves out in the open file's folder, and answers its id", async () => {
    const fake = createFakeWorkspace();
    const parentId = fake.seed.folder("Work");
    await noteFiled(fake, parentId);
    const { actions } = await pageOver(fake);

    const made = await overTheWire(
      actions.createNote({ blocks: [paragraph("m1", "moved")], title: "Moved" }),
    );

    const note = fake.file(z.string().parse(made));
    assert.strictEqual(note?.fields.parentId, parentId);
    assert.strictEqual(note?.fields.title, "Moved");
    assert.deepStrictEqual(note?.blocks, [{ block: paragraph("m1", "moved"), section: "note" }]);
  });

  it("opens a followed link's file on the stack", async () => {
    const { actions, opened } = await pageOver(createFakeWorkspace());

    actions.openFile(OTHER);
    assert.deepStrictEqual(opened, [OTHER]);
  });
});
