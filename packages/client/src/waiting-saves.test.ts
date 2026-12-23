import type { CallOutcome } from "@repo/contract/rpc/call-outcome";
import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { z } from "zod";

import { memoryKv } from "./test-support/memory-kv.test-utils.ts";
import type { MemoryKv } from "./test-support/memory-kv.test-utils.ts";
import { savesWaiting, waitingSaves } from "./waiting-saves.ts";
import type { WaitingSave } from "./waiting-saves.ts";

const NOW = 1_700_000_000_000;
const FIRST = "0190a000-0000-7000-8000-0000000000a1";
const SECOND = "0190a000-0000-7000-8000-0000000000a2";
const THIRD = "0190a000-0000-7000-8000-0000000000a3";

const pageSchema = z.object({ url: z.string() });

type Page = z.infer<typeof pageSchema>;

const queueOver = (storage: MemoryKv = memoryKv()) => ({
  saves: waitingSaves({
    payload: pageSchema,
    prefix: "save:",
    sameSave: (a, b) => a.url === b.url,
    storage,
  }),
  storage,
});

const stampOf = (opId: string) => ({
  id: opId.replace(/a(?=\d$)/u, "1"),
  opId,
  savedAt: NOW + Number(opId.at(-1)) * 1000,
});

const pageOf = (opId: string) =>
  ({ url: `https://example.test/${opId.at(-1) ?? ""}` }) satisfies Page;

const ANSWERED = { answer: null, kind: "answered" } as const;
const FULL = { code: "QUOTA", kind: "refused", message: "Your workspace is full." } as const;

const sending = (answers: Readonly<Record<string, CallOutcome<null> | { kind: "skipped" }>>) => {
  const sent: string[] = [];

  return {
    send: async (save: WaitingSave<Page>) => {
      sent.push(save.opId);

      return answers[save.opId] ?? ANSWERED;
    },
    sent,
  };
};

describe("a waiting save", () => {
  it("is kept under one key before any call, and listed oldest first", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const first = await saves.keep(stampOf(FIRST), pageOf(FIRST));

    assert.deepStrictEqual(first, { ...stampOf(FIRST), payload: pageOf(FIRST), refused: null });
    assert.deepStrictEqual([...storage.held.keys()].toSorted(), [
      `save:${FIRST}`,
      `save:${SECOND}`,
    ]);
    const listed = await saves.list();
    assert.deepStrictEqual(
      listed.map((save) => save.opId),
      [FIRST, SECOND],
    );
  });

  it("is read from the store at every step, so a queue made later holds what an earlier one kept", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));

    const relaunched = queueOver(storage).saves;
    const { send, sent } = sending({});
    await relaunched.pass(send);
    assert.deepStrictEqual(sent, [FIRST]);
    assert.deepStrictEqual(await saves.list(), []);
  });

  it("goes once it lands, and the pass goes on to the next", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const { send, sent } = sending({});
    await saves.pass(send);
    assert.deepStrictEqual(sent, [FIRST, SECOND]);
    assert.deepStrictEqual([...storage.held.keys()], []);
  });

  for (const waitsFor of ["connection", "sign-in", "update"] as const) {
    it(`stays as it was kept while it waits for ${waitsFor}, and the rest wait with it`, async () => {
      const { saves } = queueOver();
      const first = await saves.keep(stampOf(FIRST), pageOf(FIRST));
      const second = await saves.keep(stampOf(SECOND), pageOf(SECOND));
      const { send, sent } = sending({ [FIRST]: { for: waitsFor, kind: "wait" } });
      await saves.pass(send);
      assert.deepStrictEqual(sent, [FIRST]);
      assert.deepStrictEqual(await saves.list(), [first, second]);
    });
  }

  it("is parked with the workspace's words when no resend can land it, and no pass sends it until it is tried again", async () => {
    const { saves } = queueOver();
    const first = await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const refusing = sending({ [FIRST]: FULL });
    await saves.pass(refusing.send);
    assert.deepStrictEqual(refusing.sent, [FIRST, SECOND]);
    assert.deepStrictEqual(await saves.list(), [{ ...first, refused: FULL.message }]);

    const later = sending({});
    await saves.pass(later.send);
    assert.deepStrictEqual(later.sent, []);

    await saves.retry(FIRST);
    assert.deepStrictEqual(await saves.list(), [first]);
    await saves.pass(later.send);
    assert.deepStrictEqual(later.sent, [FIRST]);
    assert.deepStrictEqual(await saves.list(), []);
  });

  it("is let go for good when the person says so", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.settle(FIRST, FULL);
    await saves.discard(FIRST);
    assert.deepStrictEqual([...storage.held.keys()], []);
  });

  it("goes with its deleted account, which stops the pass", async () => {
    const { saves } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    const second = await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const { send, sent } = sending({ [FIRST]: { kind: "gone" } });
    await saves.pass(send);
    assert.deepStrictEqual(sent, [FIRST]);
    assert.deepStrictEqual(await saves.list(), [second]);
  });

  it("is left as it is by a pass that skips it, which goes on", async () => {
    const { saves } = queueOver();
    const first = await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const { send, sent } = sending({ [FIRST]: { kind: "skipped" } });
    await saves.pass(send);
    assert.deepStrictEqual(sent, [FIRST, SECOND]);
    assert.deepStrictEqual(await saves.list(), [first]);
  });

  it("is settled by a try made outside a pass as a pass settles it", async () => {
    const { saves } = queueOver();
    const first = await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.settle(FIRST, { for: "connection", kind: "wait" });
    assert.deepStrictEqual(await saves.list(), [first]);
    await saves.settle(FIRST, FULL);
    assert.deepStrictEqual(await saves.list(), [{ ...first, refused: FULL.message }]);
    await saves.settle(FIRST, ANSWERED);
    assert.deepStrictEqual(await saves.list(), []);
  });

  it("stays gone when it was let go while its call was on its way, whatever the call answered", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    const answer = deferred();

    const passing = saves.pass(async () => {
      await answer.promise;

      return FULL;
    });

    await saves.clear();
    answer.resolve();
    await passing;
    assert.deepStrictEqual([...storage.held.keys()], []);
  });

  it("is not sent by a pass under way once it was let go", async () => {
    const { saves } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    const sent: string[] = [];
    await saves.pass(async (save) => {
      sent.push(save.opId);
      await saves.clear();

      return ANSWERED;
    });
    assert.deepStrictEqual(sent, [FIRST]);
  });

  it("is dropped, never sent, when its record is not one this build reads", async () => {
    const { saves, storage } = queueOver();
    await storage.setItem("save:broken", JSON.stringify({ payload: { url: 7 } }));
    await storage.setItem("save:torn", "{");
    await storage.setItem("other", "kept");
    const { send, sent } = sending({});
    await saves.pass(send);
    assert.deepStrictEqual(sent, []);
    assert.deepStrictEqual([...storage.held.keys()], ["other"]);
  });

  it("goes where the host names it, or with every other", async () => {
    const { saves, storage } = queueOver();
    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    const second = await saves.keep(stampOf(SECOND), pageOf(SECOND));
    await storage.setItem("other", "kept");
    await saves.clear((save) => save.opId === FIRST);
    assert.deepStrictEqual(await saves.list(), [second]);
    await saves.clear();
    assert.deepStrictEqual([...storage.held.keys()], ["other"]);
  });

  it("tells whoever listens what is kept after each change", async () => {
    const { saves } = queueOver();
    const told: string[][] = [];

    const stop = saves.onChange((kept) => {
      told.push(kept.map((save) => `${save.opId.at(-1) ?? ""}${save.refused === null ? "" : "!"}`));
    });

    await saves.keep(stampOf(FIRST), pageOf(FIRST));
    await saves.keep(stampOf(SECOND), pageOf(SECOND));
    await saves.pass(sending({ [FIRST]: FULL }).send);
    await saves.discard(FIRST);
    stop();
    await saves.keep(stampOf(THIRD), pageOf(THIRD));
    assert.deepStrictEqual(told, [["1"], ["1", "2"], ["1!", "2"], ["1!"], []]);
  });

  it("takes the place of one the same that waits, so a page saved again waits once, and leaves one parked", async () => {
    const { saves } = queueOver();
    const page = pageOf(FIRST);
    await saves.keep(stampOf(FIRST), page);
    await saves.settle(FIRST, FULL);
    await saves.keep(stampOf(SECOND), page);
    const third = await saves.keep(stampOf(THIRD), page);
    assert.deepStrictEqual(await saves.list(), [
      { ...stampOf(FIRST), payload: page, refused: FULL.message },
      third,
    ]);
  });

  it("joins a refusal of one the same already parked, which keeps its op id and takes the newest words", async () => {
    const { saves } = queueOver();
    const page = pageOf(FIRST);
    const parked = await saves.keep(stampOf(FIRST), page);
    await saves.settle(FIRST, FULL);
    await saves.keep(stampOf(SECOND), page);
    await saves.keep(stampOf(THIRD), pageOf(THIRD));
    const again = { ...FULL, message: "Your workspace is still full." };
    await saves.pass(sending({ [SECOND]: again, [THIRD]: FULL }).send);
    assert.deepStrictEqual(await saves.list(), [
      { ...parked, refused: again.message },
      { ...stampOf(THIRD), payload: pageOf(THIRD), refused: FULL.message },
    ]);
  });

  it("retains the previous capture across a restart if its replacement cannot be written", async () => {
    const { saves, storage } = queueOver();
    const page = pageOf(FIRST);
    const previous = await saves.keep(stampOf(FIRST), page);
    storage.failWrites(true);
    await assert.rejects(saves.keep(stampOf(SECOND), page), /full/u);
    storage.failWrites(false);
    const relaunched = queueOver(storage).saves;
    assert.deepStrictEqual(await relaunched.list(), [previous]);
    const replacement = await relaunched.keep(stampOf(SECOND), page);
    await relaunched.keep(stampOf(SECOND), page);
    assert.deepStrictEqual(await relaunched.list(), [replacement]);
  });

  it("keeps both records if it cannot update an earlier refusal", async () => {
    const { saves, storage } = queueOver();
    const page = pageOf(FIRST);
    const first = await saves.keep(stampOf(FIRST), page);
    await saves.settle(FIRST, FULL);
    const next = await saves.keep(stampOf(SECOND), page);
    storage.failWrites(true);
    await assert.rejects(saves.settle(SECOND, FULL), /full/u);
    storage.failWrites(false);
    assert.deepStrictEqual(await saves.list(), [{ ...first, refused: FULL.message }, next]);
  });

  it("says a store that would not write, and keeps nothing", async () => {
    const { saves, storage } = queueOver();
    storage.failWrites(true);
    await assert.rejects(saves.keep(stampOf(FIRST), pageOf(FIRST)), /full/u);
    storage.failWrites(false);
    assert.deepStrictEqual(await saves.list(), []);
  });
});

test("counts the saves that wait in one phrase for every device", () => {
  assert.deepStrictEqual([1, 2].map(savesWaiting), ["1 save waiting", "2 saves waiting"]);
});
