import { setTimeout } from "node:timers/promises";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { htmlPage, redirect, serveWeb } from "../test-support/fill-web.test-utils.ts";
import { pageFetch } from "./page-fetch.ts";
import type { HopFetch, PageRequest } from "./page-fetch.ts";
import { PrivateAddressError } from "./public-dispatcher.ts";
import { readPage } from "./read-page.ts";

const readerOver = (fetch: HopFetch) => pageFetch({ deadlineMs: 20_000, fetch });

const slow: HopFetch = async (_url, init) => {
  await setTimeout(200);
  init.signal.throwIfAborted();

  return new Response("<p>too late</p>", { headers: { "content-type": "text/html" } });
};

const down: HopFetch = async () => {
  await Promise.resolve();
  throw new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED") });
};

const resolvingPrivately = (privateHost: string, routes: Parameters<typeof serveWeb>[0] = {}) =>
  (async (url, init) => {
    if (new URL(url).hostname === privateHost) {
      throw new TypeError("fetch failed", { cause: new PrivateAddressError(privateHost) });
    }

    return await serveWeb(routes).fetch(url, init);
  }) satisfies HopFetch;

const asking = (url: string, overrides: Partial<PageRequest> = {}) =>
  ({
    accept: "text/html",
    maxBytes: 1024,
    overflow: "truncate",
    url,
    ...overrides,
  }) satisfies PageRequest;

describe("what the cloud never asks", () => {
  for (const [url] of [
    ["ftp://files.example/report.pdf"],
    ["file:///etc/passwd"],
    ["data:text/html,hello"],
    ["https://pages.example:8443/post"],
    ["http://pages.example:22/"],
    ["not an address"],
  ] as const) {
    it(`refuses ${url}, off the web or off its ports`, async () => {
      const web = serveWeb({});
      assert.deepStrictEqual(await readerOver(web.fetch)(asking(url)), {
        failure: { kind: "refused", refusal: "off-web" },
        ok: false,
      });
      assert.deepStrictEqual(web.asked, []);
    });
  }

  for (const [url] of [
    ["http://localhost/"],
    ["http://app.localhost/"],
    ["http://nas/"],
    ["http://printer.local/"],
    ["http://metadata.google.internal/"],
  ] as const) {
    it(`refuses ${url}, a name for private space, as the saved address's own place`, async () => {
      const web = serveWeb({});
      assert.deepStrictEqual(await readerOver(web.fetch)(asking(url)), {
        failure: { kind: "refused", refusal: "private-network" },
        ok: false,
      });
      assert.deepStrictEqual(web.asked, []);
    });
  }

  for (const [url] of [
    ["http://93.184.216.34/post"],
    ["http://[2606:4700:4700::1111]/"],
    ["http://127.0.0.1/"],
    ["http://192.168.1.1/"],
    ["http://169.254.169.254/latest/meta-data/"],
    ["http://192.0.2.10/post"],
    ["http://[::1]/"],
    ["http://[fd00::1]/"],
    ["http://2130706433/"],
    ["http://0177.0.0.1/"],
    ["http://0x7f.0.0.1/"],
    ["http://0xa000001/"],
    ["http://127.1/"],
    ["http://127.0.0.1./"],
    ["http://[::ffff:192.168.0.1]/"],
  ] as const) {
    it(`refuses ${url}, an address written as numbers, wherever it points`, async () => {
      const web = serveWeb({});
      assert.deepStrictEqual(await readerOver(web.fetch)(asking(url)), {
        failure: { kind: "refused", refusal: "address-literal" },
        ok: false,
      });
      assert.deepStrictEqual(web.asked, []);
    });
  }

  it("asks a name that only holds numbers as any other name", async () => {
    const web = serveWeb({ "https://172.16.example/": htmlPage("<p>a name</p>") });
    assert.partialDeepStrictEqual(await readerOver(web.fetch)(asking("https://172.16.example/")), {
      ok: true,
    });
    assert.deepStrictEqual(
      web.asked.map((hop) => hop.url),
      ["https://172.16.example/"],
    );
  });

  it("drops a credential the address carries, and sends no cookie of its own", async () => {
    const web = serveWeb({ "https://pages.example/post": htmlPage("<p>hi</p>") });

    const fetched = await readerOver(web.fetch)(
      asking("https://someone:secret@pages.example/post"),
    );

    assert.strictEqual(fetched.ok, true);
    assert.deepStrictEqual(
      web.asked.map((hop) => hop.url),
      ["https://pages.example/post"],
    );
    const [hop] = web.asked;
    assert.strictEqual(hop?.headers.get("authorization"), null);
    assert.strictEqual(hop?.headers.get("cookie"), null);
    assert.strictEqual(hop?.redirect, "manual");
  });
});

describe("a redirect", () => {
  it("is followed to a public page, relative or whole, each hop judged where it points", async () => {
    const web = serveWeb({
      "https://a.example/start": redirect("/next", 301),
      "https://a.example/next": redirect("https://b.example/end", 308),
      "https://b.example/end": htmlPage("<p>arrived</p>"),
    });

    const fetched = await readerOver(web.fetch)(asking("https://a.example/start"));
    assert.partialDeepStrictEqual(fetched, { ok: true, page: { url: "https://b.example/end" } });
    assert.deepStrictEqual(
      web.asked.map((hop) => hop.url),
      ["https://a.example/start", "https://a.example/next", "https://b.example/end"],
    );
  });

  for (const [location, refusal] of [
    ["http://localhost/", "private-from-public"],
    ["http://router.lan/", "private-from-public"],
    ["http://nas/", "private-from-public"],
    ["http://127.0.0.1/", "address-literal"],
    ["http://10.0.0.5/", "address-literal"],
    ["http://0x7f.1/", "address-literal"],
    ["http://[::ffff:a00:5]/", "address-literal"],
    ["http://93.184.216.34/", "address-literal"],
  ] as const) {
    it(`to ${location} is refused as ${refusal}, and not asked`, async () => {
      const web = serveWeb({ "https://a.example/start": redirect(location) });
      assert.deepStrictEqual(await readerOver(web.fetch)(asking("https://a.example/start")), {
        failure: { kind: "refused", refusal },
        ok: false,
      });
      assert.deepStrictEqual(
        web.asked.map((hop) => hop.url),
        ["https://a.example/start"],
      );
    });
  }

  it("off the web is refused too", async () => {
    const web = serveWeb({ "https://a.example/start": redirect("ftp://a.example/file") });
    assert.deepStrictEqual(await readerOver(web.fetch)(asking("https://a.example/start")), {
      failure: { kind: "refused", refusal: "off-web" },
      ok: false,
    });
  });

  it("is followed five times at most", async () => {
    const routes = Object.fromEntries(
      Array.from({ length: 7 }, (_, hop) => [
        `https://loop.example/${String(hop)}`,
        redirect(`https://loop.example/${String(hop + 1)}`),
      ]),
    );

    const web = serveWeb(routes);
    assert.deepStrictEqual(await readerOver(web.fetch)(asking("https://loop.example/0")), {
      failure: { kind: "redirects" },
      ok: false,
    });
    assert.strictEqual(web.asked.length, 6);
  });
});

describe("the caps", () => {
  it("keep a page's head when it runs past its cap, and say it was cut", async () => {
    const web = serveWeb({ "https://big.example/": () => new Response("x".repeat(5000)) });
    const fetched = await readerOver(web.fetch)(asking("https://big.example/", { maxBytes: 1000 }));
    assert.partialDeepStrictEqual(fetched, { ok: true, page: { truncated: true } });
    assert.strictEqual(fetched.ok && fetched.page.bytes.length, 1000);
  });

  it("refuse a cover past its cap, by the size declared or by the bytes counted", async () => {
    const web = serveWeb({
      "https://big.example/counted": () =>
        new Response(
          new ReadableStream({
            start: (controller) => {
              controller.enqueue(new Uint8Array(700));
              controller.enqueue(new Uint8Array(700));
              controller.close();
            },
          }),
        ),
      "https://big.example/declared": () =>
        new Response("x".repeat(10), { headers: { "content-length": "999999" } }),
    });

    const refuse = { maxBytes: 1000, overflow: "refuse" } as const;
    assert.deepStrictEqual(
      await readerOver(web.fetch)(asking("https://big.example/declared", refuse)),
      {
        failure: { bytes: 999_999, kind: "too-large" },
        ok: false,
      },
    );
    assert.deepStrictEqual(
      await readerOver(web.fetch)(asking("https://big.example/counted", refuse)),
      {
        failure: { bytes: 1400, kind: "too-large" },
        ok: false,
      },
    );
  });

  it("read the type and charset a page declares", async () => {
    const web = serveWeb({
      "https://pages.example/": () =>
        new Response("<p>hi</p>", {
          headers: { "content-type": 'Text/HTML; charset="ISO-8859-1"' },
        }),
    });

    assert.partialDeepStrictEqual(await readerOver(web.fetch)(asking("https://pages.example/")), {
      ok: true,
      page: { charset: "ISO-8859-1", mediaType: "text/html", truncated: false },
    });
  });
});

describe("a page that did not answer", () => {
  it("says a status outside 2xx in the standard's words, a busy one as worth a later try", async () => {
    const web = serveWeb({
      "https://busy.example/": htmlPage("", 429),
      "https://gone.example/": htmlPage("", 410),
    });

    assert.deepStrictEqual(await readerOver(web.fetch)(asking("https://gone.example/")), {
      failure: { kind: "status", reason: "gone", status: 410, transient: false },
      ok: false,
    });
    assert.deepStrictEqual(await readerOver(web.fetch)(asking("https://busy.example/")), {
      failure: { kind: "status", reason: "too many requests", status: 429, transient: true },
      ok: false,
    });
  });

  it("stops a read past its deadline, which the reading asks again later", async () => {
    const patient = pageFetch({ deadlineMs: 20, fetch: slow });
    assert.deepStrictEqual(await patient(asking("https://slow.example/")), {
      failure: { kind: "timeout" },
      ok: false,
    });

    const read = await readPage(
      { fetch: patient, keep: async () => await Promise.resolve(null) },
      { coverHint: null, itemId: "i", url: "https://slow.example/" },
    );

    assert.deepStrictEqual(read, { kind: "retry", sentence: "The page took too long to answer." });
  });

  it("says a connection that failed as worth a later try", async () => {
    assert.deepStrictEqual(await readerOver(down)(asking("https://down.example/")), {
      failure: { kind: "unreachable" },
      ok: false,
    });
  });
});

describe("a name that resolved into private space", () => {
  it("is said as the saved address's own place, with no try again", async () => {
    assert.deepStrictEqual(
      await readerOver(resolvingPrivately("intranet.example"))(asking("https://intranet.example/")),
      {
        failure: { kind: "refused", refusal: "private-network" },
        ok: false,
      },
    );
  });

  it("is said as a public page pointing there when a redirect led to it", async () => {
    const fetch = resolvingPrivately("intranet.example", {
      "https://a.example/start": redirect("https://intranet.example/admin"),
    });

    assert.deepStrictEqual(await readerOver(fetch)(asking("https://a.example/start")), {
      failure: { kind: "refused", refusal: "private-from-public" },
      ok: false,
    });
  });
});
