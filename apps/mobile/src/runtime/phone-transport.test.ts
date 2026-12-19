import type { V1Transport } from "@repo/contract/rpc/call-outcome";
import { PHONE_ORIGIN } from "@repo/contract/origin";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { downloadBlob, phoneTransport } from "./phone-transport.ts";

const SHA = "a".repeat(64);
const CLIP = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70]);

const answering = (response: () => Response) => {
  const asked: string[] = [];

  const transport: V1Transport = {
    fetch: async (request) => {
      asked.push(new URL(request.url).pathname);

      return await Promise.resolve(response());
    },
    origin: "https://cloud.test",
  };

  return { asked, transport };
};

const hashing = (sha: string) => async () => await Promise.resolve(sha);

describe("a file fetched from the cloud", () => {
  it("comes with the type the cloud serves it as", async () => {
    const { asked, transport } = answering(
      () => new Response(CLIP, { headers: { "content-type": "video/mp4" } }),
    );

    assert.deepStrictEqual(await downloadBlob(transport, hashing(SHA), SHA), {
      bytes: CLIP,
      mime: "video/mp4",
    });
    assert.deepStrictEqual(asked, [`/v1/blobs/${SHA}`]);
  });

  it("comes as plain bytes when the cloud names no type", async () => {
    const { transport } = answering(() => new Response(CLIP));
    assert.partialDeepStrictEqual(await downloadBlob(transport, hashing(SHA), SHA), {
      mime: "application/octet-stream",
    });
  });

  it("is none when the cloud holds none, and refused when it came changed", async () => {
    const missing = answering(() => new Response(null, { status: 404 }));
    assert.strictEqual(await downloadBlob(missing.transport, hashing(SHA), SHA), null);
    const changed = answering(() => new Response(CLIP));
    await assert.rejects(
      downloadBlob(changed.transport, hashing("b".repeat(64)), SHA),
      /changed on the way/u,
    );
  });
});

const sentWith = async (cookie: string | null) => {
  const sent: Request[] = [];

  const transport = phoneTransport({
    build: { platform: "mobile", version: "1.2.3" },
    cookie: async () => await Promise.resolve(cookie),
    fetch: async (request) => {
      sent.push(request);

      return await Promise.resolve(new Response(null, { status: 204 }));
    },
    origin: "https://cloud.test",
  });

  await transport.fetch(new Request("https://cloud.test/v1/rpc/workspace/changes"));
  const [request] = sent;

  if (request === undefined) {
    throw new Error("the transport sent nothing");
  }

  return request;
};

describe("a request to the cloud", () => {
  it("carries the build and the kept session, under the app's scheme, and no cookie of the system's", async () => {
    const request = await sentWith("better-auth.session_token=signed");
    assert.deepStrictEqual(Object.fromEntries(request.headers), {
      cookie: "better-auth.session_token=signed",
      "expo-origin": PHONE_ORIGIN,
      "x-inteligir-build": "1.2.3+mobile",
    });
    assert.strictEqual(request.credentials, "omit");
  });

  it("carries no cookie while the phone keeps no session", async () => {
    const request = await sentWith(null);
    assert.strictEqual(request.headers.has("cookie"), false);
  });
});
