import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FOLDER_REFUSAL,
  MAX_PASTED_LINKS,
  filesPayload,
  isEmptyPayload,
  payloadFrom,
} from "./capture-payload.ts";
import type { TransferLike } from "./capture-payload.ts";

interface FakeTransfer {
  data?: Record<string, string>;
  files?: File[];
  folders?: string[];
}

const transfer = ({ data = {}, files = [], folders = [] }: FakeTransfer) =>
  ({
    files,
    getData: (format) => data[format] ?? "",
    items: files.map((file) => ({
      getAsFile: () => file,
      kind: "file",
      webkitGetAsEntry: () => ({ isDirectory: folders.includes(file.name) }),
    })),
  }) satisfies TransferLike;

const fileOf = (name: string, bytes = 4) => new File([new Uint8Array(bytes)], name) satisfies File;

const oversized = (name: string) => {
  const file = fileOf(name);
  Object.defineProperty(file, "size", { value: BLOB_MAX_BYTES + 1 });

  return file;
};

describe("what a paste or a drop holds", () => {
  it("is nothing when nothing came", () => {
    assert.strictEqual(isEmptyPayload(payloadFrom(null)), true);
    assert.strictEqual(
      isEmptyPayload(payloadFrom(transfer({ data: { "text/plain": "  " } }))),
      true,
    );
  });

  it("takes the files over the link a dragged image carries too", () => {
    const image = fileOf("photo.png");

    const payload = payloadFrom(
      transfer({ data: { "text/uri-list": "https://example.com/photo.png" }, files: [image] }),
    );

    assert.deepStrictEqual(payload.files, [image]);
    assert.deepStrictEqual(payload.urls, []);
  });

  it("refuses a folder and a file over the cap in the words the user reads", () => {
    const payload = payloadFrom(
      transfer({
        files: [fileOf("Trip"), oversized("Lecture.mp4"), fileOf("notes.pdf")],
        folders: ["Trip"],
      }),
    );

    assert.deepStrictEqual(
      payload.files.map((file) => file.name),
      ["notes.pdf"],
    );
    assert.strictEqual(payload.refused.length, 2);
    assert.strictEqual(payload.refused[0], FOLDER_REFUSAL);
    assert.match(payload.refused[1] ?? "", /“Lecture\.mp4”/u);
  });

  it("reads the uri-list's links, skipping its comments and anything not on the web", () => {
    const payload = payloadFrom(
      transfer({
        data: {
          "text/uri-list": [
            "# a comment",
            "https://a.example/one",
            "file:///Users/kyh/secret.txt",
            "https://a.example/one",
            "mailto:someone@example.com",
            "https://b.example/two",
          ].join("\r\n"),
        },
      }),
    );

    assert.deepStrictEqual(payload.urls, [
      { title: null, url: "https://a.example/one" },
      { title: null, url: "https://b.example/two" },
    ]);
  });

  it("titles a link from Firefox's pairs", () => {
    const payload = payloadFrom(
      transfer({
        data: {
          "text/uri-list": "https://a.example/one\nhttps://b.example/two",
          "text/x-moz-url": "https://b.example/two\nFirefox two",
        },
      }),
    );

    assert.deepStrictEqual(payload.urls, [
      { title: null, url: "https://a.example/one" },
      { title: "Firefox two", url: "https://b.example/two" },
    ]);
  });

  it("takes plain text only when every line is a web link", () => {
    assert.deepStrictEqual(
      payloadFrom(transfer({ data: { "text/plain": "https://a.example\n\nhttps://b.example" } }))
        .urls,
      [
        { title: null, url: "https://a.example" },
        { title: null, url: "https://b.example" },
      ],
    );
    assert.deepStrictEqual(
      payloadFrom(transfer({ data: { "text/plain": "read https://a.example later" } })).urls,
      [],
    );
  });

  it("keeps at most the paste's cap of links", () => {
    const many = Array.from(
      { length: MAX_PASTED_LINKS + 5 },
      (_, at) => `https://e.example/${String(at)}`,
    );

    assert.strictEqual(
      payloadFrom(transfer({ data: { "text/plain": many.join("\n") } })).urls.length,
      MAX_PASTED_LINKS,
    );
  });
});

describe("what the file picker handed over", () => {
  it("holds a picked file to the same cap as a drop", () => {
    const kept = fileOf("a.pdf");
    const payload = filesPayload([kept, oversized("b.mov")]);
    assert.deepStrictEqual(payload.files, [kept]);
    assert.strictEqual(payload.refused.length, 1);
    assert.deepStrictEqual(payload.urls, []);
  });
});
