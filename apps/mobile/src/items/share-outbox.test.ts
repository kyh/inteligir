import { uploadBlob, v1Client } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { createFakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import type { FakeCell, FakeDevice } from "@repo/contract/test-support/fake-cell.test-utils";
import { WEB_URL_RULE } from "@repo/contract/items/item-kind";
import { fileSha } from "@repo/contract/workspace/file-sha";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { memoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import type { MemoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import { createPhoneSaves } from "./phone-saves.ts";
import { createShareOutbox } from "./share-outbox.ts";

const PAGE = "https://example.com/later";

const idSource = () => {
  let next = 0;

  return () => {
    next += 1;

    return `0190a000-0000-7000-8000-${next.toString(16).padStart(12, "0")}`;
  };
};

const phoneOver = (device: FakeDevice, storage: MemoryKv = memoryKv()) => {
  const ended: SessionEnd[] = [];
  let landings = 0;

  const saves = createPhoneSaves({
    client: v1Client(device.transport, (end) => {
      ended.push(end);
    }),
    files: {
      keep: async () => {
        await Promise.resolve();
      },
    },
    newBlockId: idSource(),
    landed: () => {
      landings += 1;
    },
    newId: idSource(),
    now: () => 1_700_000_000_000,
    sha256Hex: async (bytes) => await Promise.resolve(fileSha(bytes)),
    upload: async (file) => {
      await uploadBlob(device.transport, file);
    },
  });

  const shares = createShareOutbox({ saves, storage });

  return { ended, landings: () => landings, saves, shares, storage };
};

const itemsAt = (cell: FakeCell, url: string) =>
  [...cell.items().values()].filter((item) => item.fields.url === url);

describe("the shares this phone keeps until the cloud takes them", () => {
  it("keeps a share before it is sent, so one made offline waits", async () => {
    const cell = createFakeCell();
    const device = cell.device("phone");
    const { shares, storage } = phoneOver(device);
    device.setOffline(true);

    const kept = await shares.keep({ kind: "link", note: "For Tuesday.", title: null, url: PAGE });

    if (kept === null) {
      throw new Error("the outbox refused a share while signed in");
    }

    assert.strictEqual(storage.held.has(`share:${kept.opId}`), true);
    assert.strictEqual(await shares.deliver(kept.opId), null);
    assert.strictEqual(shares.waiting.get().length, 1);
    assert.strictEqual(cell.items().size, 0);
  });

  it("still holds a waiting share after a relaunch, and lands it once the cloud can be reached", async () => {
    const cell = createFakeCell();
    const device = cell.device("phone");
    const first = phoneOver(device);
    device.setOffline(true);
    await first.shares.keep({ kind: "link", note: null, title: null, url: PAGE });
    await first.shares.flush();

    const relaunched = phoneOver(device, first.storage);
    await relaunched.shares.load();
    assert.strictEqual(relaunched.shares.waiting.get().length, 1);
    device.setOffline(false);
    await relaunched.shares.flush();

    assert.strictEqual(itemsAt(cell, PAGE).length, 1);
    assert.deepStrictEqual(relaunched.shares.waiting.get(), []);
    assert.deepStrictEqual([...relaunched.storage.held.keys()], []);
    assert.strictEqual(relaunched.landings(), 1);
  });

  it("lands a share once when the answer to its first send was lost", async () => {
    const cell = createFakeCell();
    const device = cell.device("phone");
    const { shares } = phoneOver(device);
    const kept = await shares.keep({ kind: "link", note: null, title: null, url: PAGE });

    if (kept === null) {
      throw new Error("the outbox refused a share while signed in");
    }

    device.loseAnswers(1);
    assert.strictEqual(await shares.deliver(kept.opId), null);

    assert.strictEqual(await shares.deliver(kept.opId), kept.id);
    assert.strictEqual(itemsAt(cell, PAGE).length, 1);
  });

  it("saves shared text as a thought named by its first line", async () => {
    const cell = createFakeCell();
    const { shares } = phoneOver(cell.device("phone"));
    const kept = await shares.keep({ kind: "text", text: "Call the printer\n\nabout the proofs" });

    if (kept === null) {
      throw new Error("the outbox refused a share while signed in");
    }

    assert.strictEqual(await shares.deliver(kept.opId), kept.id);
    assert.strictEqual(cell.item(kept.id)?.fields.title, "Call the printer");
  });

  it("parks a share no resend can land, with its words, until it is sent again or let go", async () => {
    const cell = createFakeCell();
    const { shares, storage } = phoneOver(cell.device("phone"));
    const kept = await shares.keep({ kind: "link", note: null, title: null, url: "ftp://files" });

    if (kept === null) {
      throw new Error("the outbox refused a share while signed in");
    }

    assert.strictEqual(await shares.deliver(kept.opId), null);
    assert.strictEqual(shares.waiting.get().length, 1);
    assert.partialDeepStrictEqual(shares.waiting.get(), [{ refused: WEB_URL_RULE }]);

    await shares.retry(kept.opId);
    assert.strictEqual(shares.waiting.get().length, 1);
    assert.partialDeepStrictEqual(shares.waiting.get(), [{ refused: WEB_URL_RULE }]);
    await shares.discard(kept.opId);
    assert.deepStrictEqual(shares.waiting.get(), []);
    assert.deepStrictEqual([...storage.held.keys()], []);
  });

  it("lists a link the workspace refuses once however often it is shared, and a link shared with other words apart", async () => {
    const cell = createFakeCell();
    const { shares } = phoneOver(cell.device("phone"));
    const link = { kind: "link", note: null, title: null, url: "ftp://files" } as const;
    const first = await shares.keep(link);
    const again = await shares.keep(link);
    const worded = await shares.keep({ ...link, note: "For Tuesday." });

    if (first === null || again === null || worded === null) {
      throw new Error("the outbox refused a share while signed in");
    }

    assert.deepStrictEqual(
      shares.waiting.get().map(({ opId }) => opId),
      [again.opId, worded.opId],
    );
    await shares.flush();
    await shares.keep(link);
    await shares.flush();
    assert.strictEqual(shares.waiting.get().length, 2);
    assert.partialDeepStrictEqual(shares.waiting.get(), [
      { opId: again.opId, refused: WEB_URL_RULE },
      { opId: worded.opId, refused: WEB_URL_RULE },
    ]);
  });

  it("stops a pass at a sign-in the cloud ended, sending nothing after it", async () => {
    const cell = createFakeCell();
    const { ended, shares } = phoneOver(cell.device("phone"));
    await shares.keep({ kind: "link", note: null, title: null, url: PAGE });
    await shares.keep({ kind: "link", note: null, title: null, url: `${PAGE}/2` });
    cell.signOut();

    await shares.flush();
    assert.deepStrictEqual(ended, ["signed-out"]);
    assert.strictEqual(shares.waiting.get().length, 2);
  });

  it("lets every share go when the account is left, and keeps none after", async () => {
    const cell = createFakeCell();
    const device = cell.device("phone");
    const { shares, storage } = phoneOver(device);
    device.setOffline(true);
    await shares.keep({ kind: "link", note: null, title: null, url: PAGE });

    await shares.clear();
    assert.deepStrictEqual(shares.waiting.get(), []);
    assert.deepStrictEqual([...storage.held.keys()], []);
    assert.strictEqual(
      await shares.keep({ kind: "link", note: null, title: null, url: PAGE }),
      null,
    );
  });
});

describe("the saves this phone makes", () => {
  it("says each save that landed, a note or a photo too, and never a file kept for a note", async () => {
    const cell = createFakeCell();
    const device = cell.device("phone");
    const { landings, saves } = phoneOver(device);
    const photo = { bytes: Uint8Array.of(1, 2, 3), mime: "image/png" };
    const note = await saves.newNote({ parentId: null });
    const kept = await saves.keepFile(photo);

    assert.deepStrictEqual([note.kind, kept.kind], ["landed", "landed"]);
    assert.strictEqual(landings(), 1, "a file kept for a note lists nothing new");

    const added = await saves.addFile({ ...photo, name: "Photo.png" }, { parentId: null });
    const thought = await saves.saveText("A thought", { parentId: null });
    device.setOffline(true);
    const offline = await saves.newNote({ parentId: null });

    assert.deepStrictEqual([added.kind, thought.kind, offline.kind], ["landed", "landed", "wait"]);
    assert.strictEqual(landings(), 3);
  });
});
