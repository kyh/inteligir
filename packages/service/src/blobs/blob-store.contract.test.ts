import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import assert from "node:assert/strict";
import { after, describe, it, mock } from "node:test";

import { vercelBlobStore } from "./vercel-blob-store.ts";
import { diskBlobStore } from "./disk-blob-store.ts";
import type { BlobStore } from "./blob-store.ts";
import { suiteBlobToken } from "../test-support/env.ts";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const TEN = new TextEncoder().encode("0123456789");
const PAST_A_PAGE = 1001;
const AT_ONCE = 5;
const PAGE_TEST_MS = 300_000;

const RUN = `suite-${randomUUID()}/`;

const BLOB_TOKEN = suiteBlobToken();

const DISK_FOLDER = mkdtempSync(path.join(tmpdir(), "inteligir-store-"));

const text = async (body: ReadableStream<Uint8Array>) => await new Response(body).text();

const prefixIn = () => `${RUN}files/${randomUUID()}/`;

const pathnameIn = (prefix: string) => `${prefix}${"a".repeat(64)}/${randomUUID()}`;

const putMany = async (store: BlobStore, prefix: string, count: number) => {
  const pathnames = Array.from({ length: count }, () => pathnameIn(prefix));

  for (let at = 0; at < count; at += AT_ONCE) {
    await Promise.all(
      pathnames.slice(at, at + AT_ONCE).map(async (pathname) => {
        await store.put(pathname, TEN, "image/png");
      }),
    );
  }

  return pathnames;
};

const twoChunks = async function* twoChunks() {
  yield await Promise.resolve(TEN.subarray(0, 4));
  yield TEN.subarray(4);
};

const storeContract = (name: string, storeOf: () => BlobStore, skip: string | false = false) => {
  describe(name, () => {
    after(async () => {
      if (skip === false) {
        await storeOf().removePrefix(RUN, Date.now() + PAGE_TEST_MS);
      }
    });

    it(
      "writes an object once, reads it whole or by range, and never writes over it",
      { skip },
      async () => {
        const store = storeOf();
        const pathname = pathnameIn(prefixIn());
        await store.put(pathname, TEN, "image/png");
        assert.partialDeepStrictEqual(await store.head(pathname), { bytes: 10, mime: "image/png" });

        const whole = await store.read(pathname, null);
        assert.strictEqual(whole?.range, null);
        assert.strictEqual(await text(whole?.body ?? new ReadableStream()), "0123456789");
        const ranged = await store.read(pathname, { end: 5, start: 2 });
        assert.deepStrictEqual(ranged?.range, { end: 5, start: 2 });
        assert.strictEqual(await text(ranged?.body ?? new ReadableStream()), "2345");

        await assert.rejects(store.put(pathname, new Uint8Array([1]), "image/png"));
        assert.partialDeepStrictEqual(await store.head(pathname), { bytes: 10 });
      },
    );

    it(
      "expires an object until it is kept, and keeps only an object it holds",
      { skip },
      async () => {
        const store = storeOf();
        const kept = pathnameIn(prefixIn());
        await store.put(kept, TEN, "image/png");
        const written = await store.head(kept);
        assert.ok((written?.expiresAt ?? 0) > Date.now());
        await store.keep(kept);
        assert.partialDeepStrictEqual(await store.head(kept), { bytes: 10, expiresAt: null });
        await assert.rejects(store.keep(pathnameIn(prefixIn())));
      },
    );

    it(
      "removes one object, or every object under a prefix past a page of its listing",
      { skip, timeout: PAGE_TEST_MS },
      async () => {
        const store = storeOf();
        const mine = prefixIn();
        const [other] = await putMany(store, prefixIn(), 1);
        const pathnames = await putMany(store, mine, PAST_A_PAGE);
        const [first, second] = pathnames;
        await store.remove(first ?? "");
        assert.strictEqual(await store.head(first ?? ""), null);
        await store.remove(first ?? "");
        assert.strictEqual(await store.removePrefix(mine, Date.now() + PAGE_TEST_MS), "emptied");

        for (const pathname of [second, pathnames[PAST_A_PAGE - 2], pathnames.at(-1)]) {
          assert.strictEqual(await store.head(pathname ?? ""), null);
        }

        assert.partialDeepStrictEqual(await store.head(other ?? ""), { bytes: 10 });
      },
    );

    it(
      "names the folders directly under a prefix, each as a prefix of its own",
      { skip },
      async () => {
        const store = storeOf();
        const root = `${RUN}tree-${randomUUID()}/`;
        await store.put(`${root}a/one`, TEN, "image/png");
        await store.put(`${root}b/c/two`, TEN, "image/png");
        const folders = await store.folders(root);
        assert.deepStrictEqual(folders.toSorted(), [`${root}a/`, `${root}b/`]);
        assert.deepStrictEqual(await store.folders(`${RUN}none-${randomUUID()}/`), []);
      },
    );

    it("answers no object at a pathname it never held", { skip }, async () => {
      const store = storeOf();
      const pathname = pathnameIn(prefixIn());
      assert.strictEqual(await store.head(pathname), null);
      assert.strictEqual(await store.read(pathname, null), null);
    });
  });
};

after(async () => {
  await rm(DISK_FOLDER, { force: true, recursive: true });
});

storeContract("the folder on disk", () => diskBlobStore(DISK_FOLDER));

const BLOB_SKIP = BLOB_TOKEN === "" ? "BLOB_READ_WRITE_TOKEN is unset" : false;

storeContract("private Vercel Blob", () => vercelBlobStore(BLOB_TOKEN), BLOB_SKIP);

describe("the folder on disk alone", () => {
  it("lets an object go a day after it was written, unless it was kept", async () => {
    const store = diskBlobStore(DISK_FOLDER);
    const prefix = prefixIn();
    const lapses = pathnameIn(prefix);
    const kept = pathnameIn(prefix);
    await store.put(lapses, TEN, "image/png");
    await store.put(kept, TEN, "image/png");
    await store.keep(kept);

    mock.timers.enable({ apis: ["Date"], now: Date.now() + DAY_MS + 1000 });

    try {
      assert.strictEqual(await store.head(lapses), null);
      assert.strictEqual(await store.read(lapses, null), null);
      await assert.rejects(store.keep(lapses));
      assert.partialDeepStrictEqual(await store.head(kept), { bytes: 10, expiresAt: null });
    } finally {
      mock.timers.reset();
    }
  });

  it("takes an upload as it streams in, once, and refuses one past its size", async () => {
    const store = diskBlobStore(DISK_FOLDER);
    const pathname = `${prefixIn()}${"b".repeat(64)}/${randomUUID()}`;
    assert.strictEqual(
      await store.receive(pathname, twoChunks(), { maxBytes: 9, mime: "image/png" }),
      "too-large",
    );
    assert.strictEqual(await store.head(pathname), null);
    assert.strictEqual(
      await store.receive(pathname, twoChunks(), { maxBytes: 10, mime: "image/png" }),
      "stored",
    );
    assert.strictEqual(
      await store.receive(pathname, twoChunks(), { maxBytes: 10, mime: "image/png" }),
      "exists",
    );
    assert.partialDeepStrictEqual(await store.head(pathname), { bytes: 10, mime: "image/png" });
  });

  it("refuses a pathname outside its folder", async () => {
    const store = diskBlobStore(DISK_FOLDER);
    await assert.rejects(store.put("../escape", TEN, "image/png"), /outside/u);
  });
});

const send = async (url: string, body: Uint8Array<ArrayBuffer>, mime: string) =>
  await fetch(url, {
    body,
    credentials: "omit",
    headers: { "content-type": mime },
    method: "PUT",
  });

describe("private Vercel Blob alone", () => {
  it(
    "takes a device's upload at its ticket once, at the size and type it names",
    { skip: BLOB_SKIP },
    async () => {
      const store = vercelBlobStore(BLOB_TOKEN);
      const pathname = pathnameIn(prefixIn());

      const ticket = await store.uploadTicket({
        bytes: 10,
        mime: "image/png",
        pathname,
        validUntil: Date.now() + HOUR_MS,
      });

      assert.deepStrictEqual(ticket.headers, { "content-type": "image/png" });
      assert.partialDeepStrictEqual(await send(ticket.url, new Uint8Array(11), "image/png"), {
        ok: false,
      });
      assert.partialDeepStrictEqual(await send(ticket.url, new Uint8Array(TEN), "text/plain"), {
        ok: false,
      });
      assert.partialDeepStrictEqual(await send(ticket.url, new Uint8Array(TEN), "image/png"), {
        ok: true,
      });
      assert.partialDeepStrictEqual(await send(ticket.url, new Uint8Array(TEN), "image/png"), {
        ok: false,
      });
      const object = await store.head(pathname);
      assert.partialDeepStrictEqual(object, { bytes: 10, mime: "image/png" });
      assert.ok((object?.expiresAt ?? 0) > Date.now());
    },
  );
});
