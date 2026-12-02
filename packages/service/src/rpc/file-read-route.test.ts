import { CLIENT_BUILD_HEADER } from "@repo/contract/client-build";
import { V1_BLOBS_NAME_PARAM } from "@repo/contract/library/library-blobs";
import { PHONE_ORIGIN } from "@repo/contract/origin";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signInPhone, signUpUser } from "../test-support/auth-requests.test-utils.ts";
import { blobUrlOf, fileOf, sendFile, sha256Hex } from "../test-support/file-uploads.test-utils.ts";
import {
  buildHeaders,
  extensionHeaders,
  FLOOR_VERSION,
  pageHeaders,
  phoneHeaders,
  v1Link,
} from "../test-support/v1-link.test-utils.ts";
import { mintLibraryId } from "../library/library-ids.ts";
import { fileReadRoute } from "./file-read-route.ts";

const TEN = "0123456789";

const signedIn = async (email: string) => {
  const { cookie } = await signUpUser(email);
  const phone = await signInPhone(email);

  return { auth: phoneHeaders(phone), cookie, phone };
};

const read = async (sha: string, headers: Record<string, string>, method = "GET") =>
  await fileReadRoute(new Request(blobUrlOf(sha), { headers, method }));

const readNamed = async (sha: string, name: string, headers: Record<string, string>) => {
  const url = new URL(blobUrlOf(sha));
  url.searchParams.set(V1_BLOBS_NAME_PARAM, name);

  return await fileReadRoute(new Request(url, { headers }));
};

const drained = async (answer: Promise<Response>) => {
  const response = await answer;
  await response.arrayBuffer();

  return response;
};

const uploaded = async (auth: Record<string, string>, text = TEN, mime = "image/png") => {
  const file = fileOf(text);
  await sendFile(auth, file, mime);

  return file.sha;
};

dbSuite("a file's read", () => {
  it("reads back whole, and its head from the row alone", async () => {
    const { auth } = await signedIn("blob-read@example.test");
    const sha = await uploaded(auth);
    const whole = await read(sha, auth);
    assert.strictEqual(whole.status, 200);
    assert.strictEqual(await whole.text(), TEN);
    assert.partialDeepStrictEqual(Object.fromEntries(whole.headers), {
      "accept-ranges": "bytes",
      "content-length": "10",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-type": "image/png",
      etag: `"${sha}"`,
      "x-content-type-options": "nosniff",
    });

    const head = await read(sha, auth, "HEAD");
    assert.strictEqual(head.status, 200);
    assert.strictEqual(head.body, null);
    assert.strictEqual(head.headers.get("etag"), whole.headers.get("etag"));
    assert.strictEqual(head.headers.get("content-length"), "10");
  });

  it("answers a single range, a suffix, a range past the end and a multi-part ask", async () => {
    const { auth } = await signedIn("blob-ranges@example.test");
    const sha = await uploaded(auth);
    const ranged = async (range: string) => await read(sha, { ...auth, range });

    const first = await ranged("bytes=2-5");
    assert.strictEqual(first.status, 206);
    assert.strictEqual(first.headers.get("content-range"), "bytes 2-5/10");
    assert.strictEqual(first.headers.get("content-length"), "4");
    assert.strictEqual(await first.text(), "2345");

    const suffix = await ranged("bytes=-3");
    assert.strictEqual(suffix.status, 206);
    assert.strictEqual(suffix.headers.get("content-range"), "bytes 7-9/10");
    assert.strictEqual(await suffix.text(), "789");

    const open = await ranged("bytes=8-");
    assert.strictEqual(open.status, 206);
    assert.strictEqual(await open.text(), "89");

    for (const whole of ["bytes=0-", "bytes=0-9", "bytes=0-99"]) {
      const answer = await ranged(whole);
      assert.strictEqual(answer.status, 206, whole);
      assert.strictEqual(answer.headers.get("content-range"), "bytes 0-9/10", whole);
      assert.strictEqual(await answer.text(), TEN);
    }

    const head = await read(sha, { ...auth, range: "bytes=2-5" }, "HEAD");
    assert.strictEqual(head.status, 206);
    assert.strictEqual(head.headers.get("content-range"), "bytes 2-5/10");

    for (const past of ["bytes=20-30", "bytes=10-", "bytes=-0"]) {
      const answer = await drained(ranged(past));
      assert.strictEqual(answer.status, 416, past);
      assert.strictEqual(answer.headers.get("content-range"), "bytes */10", past);
    }

    const parts = await ranged("bytes=0-1,4-5");
    assert.strictEqual(parts.status, 200);
    assert.strictEqual(parts.headers.get("content-range"), null);
    assert.strictEqual(await parts.text(), TEN);
  });

  it("answers a range asked to the end of a long file a window at a time", async () => {
    const { auth } = await signedIn("blob-window@example.test");
    const size = 9 * 1024 * 1024;
    const bytes = new Uint8Array(size).fill(7);
    const sha = sha256Hex(bytes);
    await sendFile(auth, { bytes, sha }, "video/mp4");
    const window = 8 * 1024 * 1024;
    const first = await drained(read(sha, { ...auth, range: "bytes=0-" }));
    assert.strictEqual(first.status, 206);
    assert.strictEqual(
      first.headers.get("content-range"),
      `bytes 0-${String(window - 1)}/${String(size)}`,
    );
    const rest = await drained(read(sha, { ...auth, range: `bytes=${String(window)}-` }));
    assert.strictEqual(
      rest.headers.get("content-range"),
      `bytes ${String(window)}-${String(size - 1)}/${String(size)}`,
    );
  });

  it("answers a copy the device holds as not modified, and a precondition that fails as 412", async () => {
    const { auth } = await signedIn("blob-revalidate@example.test");
    const sha = await uploaded(auth);
    const etag = `"${sha}"`;

    const held = await drained(read(sha, { ...auth, "if-none-match": etag }));
    assert.strictEqual(held.status, 304);
    const weak = await drained(read(sha, { ...auth, "if-none-match": `"other", W/${etag}` }));
    assert.strictEqual(weak.status, 304);
    const stale = await drained(read(sha, { ...auth, "if-none-match": '"other"' }));
    assert.strictEqual(stale.status, 200);

    const rangedHeld = await read(sha, { ...auth, "if-none-match": etag, range: "bytes=0-1" });
    assert.strictEqual(rangedHeld.status, 206);
    assert.strictEqual(await rangedHeld.text(), "01");

    const mismatch = await drained(read(sha, { ...auth, "if-match": '"not-it"' }));
    assert.strictEqual(mismatch.status, 412);
    const matched = await drained(read(sha, { ...auth, "if-match": etag }));
    assert.strictEqual(matched.status, 200);
  });

  it("serves an html file under a sandbox with no script, and a PDF under its viewer's policy", async () => {
    const { auth } = await signedIn("blob-policies@example.test");

    const page = await uploaded(
      auth,
      "<html><script>alert(1)</script></html>",
      "text/html; charset=utf-8",
    );

    const html = await drained(read(page, auth));
    assert.strictEqual(html.headers.get("content-type"), "text/html");
    assert.ok((html.headers.get("content-security-policy") ?? "").includes("sandbox"));
    assert.ok(!(html.headers.get("content-security-policy") ?? "").includes("script-src"));
    assert.strictEqual(html.headers.get("referrer-policy"), "no-referrer");

    const pdf = await uploaded(auth, "%PDF-1.7", "application/pdf");
    const viewer = await drained(read(pdf, auth));
    assert.ok(!(viewer.headers.get("content-security-policy") ?? "").includes("sandbox"));
    assert.ok(
      (viewer.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'self'"),
    );
  });

  it("is named by the name an item holds it under, the one asked for if an item holds it so, and never by another", async () => {
    const { auth, cookie } = await signedIn("blob-named@example.test");
    const { library } = v1Link(auth);
    const pdf = await uploaded(auth, "%PDF-1.7 named", "application/pdf");

    const nameOf = async (answer: Promise<Response>) => {
      const response = await drained(answer);

      return response.headers.get("content-disposition");
    };

    const saved = async (name: string, savedAt: number) =>
      await library.items.createFile({
        parentId: null,
        id: mintLibraryId(savedAt),
        name,
        savedAt,
        sha: pdf,
        tags: [],
      });

    assert.strictEqual(await nameOf(read(pdf, auth)), null);
    assert.strictEqual(await nameOf(readNamed(pdf, "invoice.html", auth)), null);

    const first = "Résumé 2026 (final) 'v2'*.pdf";
    await saved(first, 1_700_000_000_000);
    const named = await drained(read(pdf, pageHeaders(cookie)));
    const disposition = named.headers.get("content-disposition") ?? "";
    assert.strictEqual(
      disposition,
      "inline; filename*=UTF-8''R%C3%A9sum%C3%A9%202026%20%28final%29%20%27v2%27%2A.pdf",
    );
    assert.strictEqual(decodeURIComponent(disposition.split("''")[1] ?? ""), first);

    const second = "講義 notes.pdf";
    await saved(second, 1_700_000_000_001);
    assert.strictEqual(await nameOf(read(pdf, auth)), disposition);
    assert.strictEqual(
      await nameOf(readNamed(pdf, second, auth)),
      "inline; filename*=UTF-8''%E8%AC%9B%E7%BE%A9%20notes.pdf",
    );
    assert.strictEqual(await nameOf(readNamed(pdf, "invoice.html", auth)), disposition);
    assert.strictEqual(
      await nameOf(read(pdf, { ...auth, range: "bytes=0-1" }, "HEAD")),
      disposition,
    );

    const unnamed = await drained(
      read(await uploaded(auth, "%PDF-1.7 other", "application/pdf"), pageHeaders(cookie)),
    );

    for (const header of [
      "cache-control",
      "content-security-policy",
      "content-type",
      "x-content-type-options",
    ]) {
      assert.strictEqual(named.headers.get(header), unnamed.headers.get(header), header);
    }
  });

  it("reads from the site's own tab, and out of every other account's reach", async () => {
    const mine = await signedIn("blob-mine@example.test");
    const theirs = await signedIn("blob-theirs@example.test");
    const sha = await uploaded(mine.auth, "only mine");

    const tab = await read(sha, pageHeaders(mine.cookie));
    assert.strictEqual(tab.status, 200);
    assert.strictEqual(await tab.text(), "only mine");
    const stranger = await drained(read(sha, theirs.auth));
    assert.strictEqual(stranger.status, 404);
  });

  it("is kept by a tab's browser, and by no HTTP cache under a device, whose own a sign-out empties", async () => {
    const { auth, cookie } = await signedIn("blob-kept@example.test");
    const sha = await uploaded(auth);

    const tab = await drained(read(sha, pageHeaders(cookie)));
    assert.strictEqual(tab.headers.get("cache-control"), "private, max-age=31536000, immutable");
    const whole = await drained(read(sha, auth));
    assert.strictEqual(whole.headers.get("cache-control"), "no-store");
    const extension = await drained(read(sha, extensionHeaders(cookie)));
    assert.strictEqual(extension.status, 200);
    assert.strictEqual(extension.headers.get("cache-control"), "no-store");
    const range = await drained(read(sha, { ...auth, range: "bytes=0-1" }));
    assert.strictEqual(range.status, 206);
    assert.strictEqual(range.headers.get("cache-control"), "no-store");
    const held = await drained(read(sha, { ...auth, "if-none-match": `"${sha}"` }));
    assert.strictEqual(held.status, 304);
    assert.strictEqual(held.headers.get("cache-control"), "no-store");
  });

  it("refuses an old build, no session and a name that is no sha", async () => {
    const { auth, phone } = await signedIn("blob-refusals@example.test");
    const { sha } = fileOf(TEN);
    const [major = "0", minor = "0"] = FLOOR_VERSION.split(".");
    const old = `${major}.${String(Number(minor) - 1)}.99+mobile`;

    const outdated = await drained(
      read(sha, { [CLIENT_BUILD_HEADER]: old, cookie: phone, "expo-origin": PHONE_ORIGIN }),
    );

    assert.strictEqual(outdated.status, 426);
    const signedOut = await drained(read(sha, buildHeaders()));
    assert.strictEqual(signedOut.status, 401);
    const misnamed = await drained(read("not-a-sha", auth));
    assert.strictEqual(misnamed.status, 404);
  });
});
