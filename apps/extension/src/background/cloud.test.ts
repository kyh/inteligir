import { RPCSerializer } from "@orpc/client";
import { fileSha } from "@repo/contract/workspace/file-sha";
import { refusalResponse } from "@repo/contract/test-support/refusal-response.test-utils";
import { QuotaError } from "@repo/contract/rpc/v1-errors";
import { http } from "msw";
import { setupServer } from "msw/node";
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { cloudOf, sendFile } from "./cloud.ts";
import { SESSION } from "./test-support/fake-cloud.test-utils.ts";

afterEach(() => {
  mock.timers.reset();
});

const network = setupServer();

before(() => {
  network.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

after(() => {
  network.close();
});

const STORE_URL = "https://vercel.com/api/blob/?pathname=files%2Fa&signature=s";

const serializer = new RPCSerializer();

const RESERVED = Response.json(
  serializer.serialize({
    headers: { "content-type": "image/png" },
    kind: "upload",
    uploadId: "upload-1",
    url: STORE_URL,
  }),
);

interface Script {
  readonly settle?: () => Response;
  readonly storing?: () => Promise<void>;
}

const cloudAnswering = (script: Script = {}) => {
  const asked: Request[] = [];
  network.use(
    http.all("*", async ({ request }) => {
      asked.push(request.clone());

      if (request.url === STORE_URL) {
        await script.storing?.();

        return new Response(null, { status: 200 });
      }

      if (request.url.endsWith("/workspace/blobs/reserve")) {
        return RESERVED.clone();
      }

      return script.settle?.() ?? Response.json(serializer.serialize({ kind: "kept" }));
    }),
  );

  return asked;
};

const keepAwake = mock.fn();

describe("the extension's calls to its cloud", () => {
  it("send a file's bytes to the store the cloud names, with none of the session's credentials", async () => {
    const asked = cloudAnswering();
    const bytes = new Uint8Array([1, 2, 3]);
    assert.deepStrictEqual(
      await sendFile(cloudOf(SESSION, "0.6.0", keepAwake), bytes, "image/png"),
      { answer: fileSha(bytes), kind: "answered" },
    );
    const [reserve, put, settle] = asked;
    assert.strictEqual(new URL(reserve?.url ?? "").pathname, "/v1/rpc/workspace/blobs/reserve");
    assert.strictEqual(reserve?.headers.get("authorization"), `Bearer ${SESSION.bearer}`);
    assert.strictEqual(reserve?.headers.get("x-inteligir-build"), "0.6.0+extension");
    assert.strictEqual(reserve?.signal.aborted, false);
    assert.strictEqual(put?.method, "PUT");
    assert.strictEqual(put?.url, STORE_URL);
    assert.strictEqual(put?.credentials, "omit");
    assert.strictEqual(put?.headers.get("authorization"), null);
    assert.strictEqual(put?.headers.get("content-type"), "image/png");
    assert.strictEqual(new URL(settle?.url ?? "").pathname, "/v1/rpc/workspace/blobs/settle");
  });

  it("keep the worker awake while a file's bytes go, and no longer", async () => {
    mock.timers.enable();
    keepAwake.mock.resetCalls();
    cloudAnswering({
      storing: async () => {
        await advanceTimers(12_000);
      },
    });
    await sendFile(cloudOf(SESSION, "0.6.0", keepAwake), new Uint8Array([1]), "image/png");
    assert.strictEqual(keepAwake.mock.callCount(), 2);
    await advanceTimers(60_000);
    assert.strictEqual(keepAwake.mock.callCount(), 2);
  });

  it("read a file the cloud refused as a call's refusal, by its code and in the cloud's words", async () => {
    cloudAnswering({
      settle: () => refusalResponse(new QuotaError({ data: { bytesCap: 1, bytesUsed: 1 } })),
    });
    assert.deepStrictEqual(
      await sendFile(cloudOf(SESSION, "0.6.0", keepAwake), new Uint8Array([1]), "image/png"),
      { code: "QUOTA", kind: "refused", message: "Your workspace is full." },
    );
  });

  it("sign every call to the workspace the same way", async () => {
    const asked = cloudAnswering({
      settle: () => Response.json({ json: null }, { status: 500 }),
    });

    await cloudOf(SESSION, "0.6.0", keepAwake)
      .saveLink({ id: "x", opId: "y", url: "https://example.test" })
      .catch(() => null);
    const [call] = asked;
    assert.strictEqual(new URL(call?.url ?? "").pathname, "/v1/rpc/workspace/files/saveLink");
    assert.strictEqual(call?.headers.get("authorization"), `Bearer ${SESSION.bearer}`);
    assert.strictEqual(call?.headers.get("x-inteligir-build"), "0.6.0+extension");
  });
});
