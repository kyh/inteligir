import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { deferred } from "@repo/contract/deferred";
import type { PixelSize } from "@repo/contract/files/sniff-media";
import { memoryFolder } from "../test-support/memory-folder.test-utils.ts";
import type { MemoryFolder } from "../test-support/memory-folder.test-utils.ts";
import { createBlobCache } from "./blob-cache.ts";
import type { BlobCachePorts, HeldBlob } from "./blob-cache.ts";

const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);
const SHA_C = "c".repeat(64);

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const pngHead = (width: number, height: number) => {
  const head = new Uint8Array(24);
  head.set(PNG);
  const view = new DataView(head.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);

  return head;
};

const AVIF = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]);

const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xc8, 0x00]);

const bytesOf = (size: number, head: Uint8Array = new Uint8Array()) => {
  const bytes = new Uint8Array(size);
  bytes.set(head);

  return bytes;
};

type Served = Map<string, Uint8Array<ArrayBuffer> | HeldBlob>;

const servedFile = (file: Uint8Array<ArrayBuffer> | HeldBlob) =>
  (file instanceof Uint8Array ? { bytes: file, mime: "image/png" } : file) satisfies HeldBlob;

const unmeasured = async () => await Promise.reject(new Error("the system was asked for a size"));

const cacheOver = (
  more: Partial<Omit<BlobCachePorts, "folder">> = {},
  folder: MemoryFolder = memoryFolder(),
) => {
  const asked: string[] = [];
  const served: Served = new Map();

  const cache = createBlobCache({
    download: async (sha) => {
      asked.push(sha);
      const file = served.get(sha);

      return await Promise.resolve(file === undefined ? null : servedFile(file));
    },
    folder,
    measure: unmeasured,
    ...more,
  });

  return { asked, cache, folder, served };
};

describe("the phone's copy of the workspace's files", () => {
  it("fetches a file the first time a screen draws it, and draws it from the phone after", async () => {
    const { asked, cache, folder, served } = cacheOver();
    served.set(SHA_A, bytesOf(10));

    assert.strictEqual(await cache.fileUri(SHA_A), `memory://${SHA_A}`);
    assert.strictEqual(await cache.fileUri(SHA_A), `memory://${SHA_A}`);
    assert.deepStrictEqual(asked, [SHA_A]);
    assert.deepStrictEqual(folder.held().toSorted(), [SHA_A, `${SHA_A}.type`]);
  });

  it("answers a file for the editor page, kept once fetched, and nothing for one the cloud lacks", async () => {
    const { asked, cache, served } = cacheOver();
    served.set(SHA_B, bytesOf(12, PNG));

    assert.deepStrictEqual(await cache.heldFile(SHA_B), {
      bytes: bytesOf(12, PNG),
      mime: "image/png",
    });
    assert.deepStrictEqual(await cache.heldFile(SHA_B), {
      bytes: bytesOf(12, PNG),
      mime: "image/png",
    });
    assert.strictEqual(await cache.heldFile(SHA_C), null);
    assert.deepStrictEqual(asked, [SHA_B, SHA_C]);
  });

  it("keeps each file's type: kept as it was sent, fetched and drawn again", async () => {
    const { asked, cache, served } = cacheOver();
    const clip = bytesOf(6);
    await cache.keep(SHA_A, { bytes: clip, mime: "video/quicktime" });
    assert.deepStrictEqual(await cache.heldFile(SHA_A), {
      bytes: clip,
      mime: "video/quicktime",
    });

    served.set(SHA_B, { bytes: bytesOf(6), mime: "video/mp4" });
    assert.partialDeepStrictEqual(await cache.heldFile(SHA_B), { mime: "video/mp4" });
    assert.partialDeepStrictEqual(
      await cache.heldFile(SHA_B),
      { mime: "video/mp4" },
      "drawn again from the phone's copy",
    );
    assert.deepStrictEqual(asked, [SHA_B], "what the phone sent is never downloaded");
  });

  it("answers nothing for a file the cloud holds none of, and fails one it cannot reach until it can", async () => {
    const asked: string[] = [];
    let down = true;

    const { cache } = cacheOver({
      download: async (sha) => {
        asked.push(sha);

        if (down) {
          throw new TypeError("the network is down");
        }

        return await Promise.resolve(
          sha === SHA_B ? servedFile(bytesOf(24, pngHead(640, 400))) : null,
        );
      },
    });

    await assert.rejects(cache.fileUri(SHA_B), /the network is down/u);
    await assert.rejects(cache.coverUri(SHA_B), /the network is down/u);
    await assert.rejects(cache.heldFile(SHA_B), /the network is down/u);

    down = false;
    assert.strictEqual(await cache.fileUri(SHA_A), null);
    assert.strictEqual(await cache.coverUri(SHA_B), `memory://${SHA_B}`, "asked again");
    assert.deepStrictEqual(asked, [SHA_B, SHA_B, SHA_B, SHA_A, SHA_B]);
  });

  it("fetches a file the OS purged again", async () => {
    const { asked, cache, folder, served } = cacheOver();
    served.set(SHA_A, bytesOf(4));
    await cache.fileUri(SHA_A);
    await folder.clear();

    assert.strictEqual(await cache.fileUri(SHA_A), `memory://${SHA_A}`);
    assert.deepStrictEqual(asked, [SHA_A, SHA_A]);
  });

  it("writes nothing fetched for an account the phone left while it came", async () => {
    const answer = deferred<HeldBlob | null>();
    const { cache, folder } = cacheOver({ download: async () => await answer.promise });

    const drawing = cache.fileUri(SHA_A);
    await cache.clear();
    answer.resolve({ bytes: bytesOf(4), mime: "image/png" });

    assert.strictEqual(await drawing, null);
    assert.deepStrictEqual(folder.held(), []);
  });

  it("draws a cover from the kept file by the size its header names, whatever its file's size", async () => {
    const { asked, cache, folder, served } = cacheOver();
    served.set(SHA_A, bytesOf(4 * 1024 * 1024, pngHead(7000, 7000)));
    served.set(SHA_B, bytesOf(100, pngHead(30_000, 30_000)));

    assert.strictEqual(await cache.coverUri(SHA_A), `memory://${SHA_A}`);
    assert.strictEqual(await cache.coverUri(SHA_B), null, "more than a phone may decode");
    assert.strictEqual(await cache.coverUri(SHA_B), null, "asked again, for the same answer");
    assert.deepStrictEqual(asked, [SHA_A, SHA_B], "kept, so asking again downloads nothing");
    assert.ok(folder.held().includes(SHA_B));
  });

  it("draws no GIF as a cover, whose frames a row would decode whole", async () => {
    const { cache, served } = cacheOver();
    served.set(SHA_A, bytesOf(100, GIF));

    assert.strictEqual(await cache.coverUri(SHA_A), null);
  });

  it("asks the system for the size of a picture whose header names none, and draws it within the same cap", async () => {
    const sizes = new Map<string, PixelSize | null>([
      [`memory://${SHA_A}`, { height: 400, width: 640 }],
      [`memory://${SHA_B}`, { height: 30_000, width: 30_000 }],
      [`memory://${SHA_C}`, null],
    ]);

    const { cache, served } = cacheOver({
      measure: async (uri) => await Promise.resolve(sizes.get(uri) ?? null),
    });

    served.set(SHA_A, bytesOf(100, AVIF));
    served.set(SHA_B, bytesOf(100, AVIF));
    served.set(SHA_C, bytesOf(100, AVIF));

    assert.strictEqual(await cache.coverUri(SHA_A), `memory://${SHA_A}`);
    assert.strictEqual(await cache.coverUri(SHA_B), null);
    assert.strictEqual(await cache.coverUri(SHA_C), null, "no picture the system reads");
  });

  it("judges a cover once: its verdict is kept beside it, for the next launch too", async () => {
    const measured: string[] = [];

    const measure = async (uri: string) => {
      measured.push(uri);

      return await Promise.resolve({ height: 400, width: 640 });
    };

    const { cache, folder, served } = cacheOver({ measure });
    served.set(SHA_A, bytesOf(100, AVIF));
    served.set(SHA_B, bytesOf(100, pngHead(30_000, 30_000)));
    await cache.coverUri(SHA_A);
    await cache.coverUri(SHA_B);

    const relaunched = cacheOver({ measure }, folder);
    assert.strictEqual(await relaunched.cache.coverUri(SHA_A), `memory://${SHA_A}`);
    assert.strictEqual(await relaunched.cache.coverUri(SHA_B), null);
    assert.deepStrictEqual(measured, [`memory://${SHA_A}`]);
    assert.deepStrictEqual(relaunched.asked, []);
  });

  it("judges a file kept with no verdict from its bytes, as a photo this phone sent is", async () => {
    const { asked, cache } = cacheOver();
    await cache.keep(SHA_A, { bytes: bytesOf(100, pngHead(640, 400)), mime: "image/png" });
    await cache.keep(SHA_B, { bytes: bytesOf(100, pngHead(30_000, 30_000)), mime: "image/png" });

    assert.strictEqual(await cache.coverUri(SHA_A), `memory://${SHA_A}`);
    assert.strictEqual(await cache.coverUri(SHA_B), null);
    assert.deepStrictEqual(asked, []);
  });

  it("keeps no verdict the system could not give, and asks again", async () => {
    let busy = true;

    const { cache, served } = cacheOver({
      measure: async () => {
        if (busy) {
          busy = false;
          throw new Error("busy");
        }

        return await Promise.resolve({ height: 400, width: 640 });
      },
    });

    served.set(SHA_A, bytesOf(100, AVIF));

    await assert.rejects(cache.coverUri(SHA_A), /busy/u);
    assert.strictEqual(await cache.coverUri(SHA_A), `memory://${SHA_A}`);
  });

  it("keeps no verdict for an account the phone left while its cover was measured", async () => {
    const size = deferred<PixelSize | null>();
    const { cache, folder, served } = cacheOver({ measure: async () => await size.promise });
    served.set(SHA_A, bytesOf(100, AVIF));

    const drawing = cache.coverUri(SHA_A);
    await waitFor(() => {
      assert.ok(folder.held().includes(SHA_A));
    });
    await cache.clear();
    size.resolve({ height: 400, width: 640 });

    assert.strictEqual(await drawing, null);
    assert.deepStrictEqual(folder.held(), []);
  });

  it("fetches a file once however many screens ask for it at once", async () => {
    const answer = deferred<HeldBlob | null>();
    const asked: string[] = [];

    const { cache } = cacheOver({
      download: async (sha) => {
        asked.push(sha);

        return await answer.promise;
      },
    });

    const drawing = [cache.fileUri(SHA_A), cache.fileUri(SHA_A), cache.coverUri(SHA_A)];
    answer.resolve({ bytes: bytesOf(24, pngHead(640, 400)), mime: "image/png" });

    assert.deepStrictEqual(await Promise.all(drawing), [
      `memory://${SHA_A}`,
      `memory://${SHA_A}`,
      `memory://${SHA_A}`,
    ]);
    assert.deepStrictEqual(asked, [SHA_A]);
  });
});
