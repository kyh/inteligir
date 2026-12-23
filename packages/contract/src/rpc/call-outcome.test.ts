import { createORPCErrorFromJson } from "@orpc/client";
import { implement } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";

import { V1_RPC_PATH, v1Contract } from "./v1-contract.ts";
import type { V1Client } from "./v1-contract.ts";
import { refusalResponse } from "../test-support/refusal-response.test-utils.ts";
import {
  BlobMismatchError,
  ClientOutdatedError,
  QuotaError,
  TooManyRequestsError,
  V1_ERROR_STATUS_MAP,
} from "./v1-errors.ts";
import { outcomeOf, sessionEndOf, sharedFailure, uploadBlob } from "./call-outcome.ts";
import type { CallOutcome, SessionEnd, V1Transport } from "./call-outcome.ts";

const CHANGE_REFUSED = "Your workspace couldn't take this change.";
const ORIGIN = "http://localhost:5174";

const FILE = { bytes: new Uint8Array([1, 2, 3]), mime: "image/png", sha: "a".repeat(64) };

type Files = V1Client["workspace"]["blobs"];

type Reserved = Awaited<ReturnType<Files["reserve"]>>;

type Settled = Awaited<ReturnType<Files["settle"]>>;

const TO_THE_STORE: Reserved = {
  headers: { "content-type": FILE.mime },
  kind: "upload",
  uploadId: "upload-1",
  url: "/store/upload-1",
};

const elsewhere = setupServer();

before(() => {
  elsewhere.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  elsewhere.resetHandlers();
});

after(() => {
  elsewhere.close();
});

interface Script {
  readonly reserve?: () => Reserved;
  readonly store?: () => Response;
  readonly settle?: () => Settled;
  readonly busy?: () => Response;
}

const spentMinute = (retryAfter: string | null) => () => {
  const refused = refusalResponse(new TooManyRequestsError());

  if (retryAfter !== null) {
    refused.headers.set("retry-after", retryAfter);
  }

  return refused;
};

const cloudOf = (script: Script) => {
  const asked: string[] = [];
  const stored: { readonly bytes: Uint8Array; readonly type: string | null }[] = [];
  const os = implement(v1Contract);

  const handler = new RPCHandler(
    {
      workspace: {
        blobs: {
          reserve: os.workspace.blobs.reserve.handler(() =>
            (script.reserve ?? (() => TO_THE_STORE))(),
          ),
          settle: os.workspace.blobs.settle.handler(({ input }) => {
            assert.deepStrictEqual(input, { sha: FILE.sha, uploadId: "upload-1" });

            return (script.settle ?? (() => ({ kind: "kept" }) satisfies Settled))();
          }),
        },
      },
    },
    { errorStatuses: V1_ERROR_STATUS_MAP },
  );

  const transport: V1Transport = {
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const call = `${request.method} ${pathname}`;
      const firstTry = !asked.includes(call);
      asked.push(call);

      if (pathname.startsWith(V1_RPC_PATH)) {
        if (firstTry && script.busy !== undefined) {
          return script.busy();
        }

        const { response } = await handler.handle(request, { prefix: V1_RPC_PATH });

        return response ?? new Response(null, { status: 404 });
      }

      stored.push({
        bytes: new Uint8Array(await request.arrayBuffer()),
        type: request.headers.get("content-type"),
      });

      return (script.store ?? (() => new Response(null, { status: 200 })))();
    },
    origin: ORIGIN,
  };

  return { asked, stored, transport };
};

const RESERVE = `POST ${V1_RPC_PATH}/workspace/blobs/reserve`;
const SETTLE = `POST ${V1_RPC_PATH}/workspace/blobs/settle`;

describe(uploadBlob.name, () => {
  it("sends nothing of a file the workspace holds", async () => {
    const cloud = cloudOf({ reserve: () => ({ kind: "held" }) });
    await uploadBlob(cloud.transport, FILE);
    assert.deepStrictEqual(cloud.asked, [RESERVE]);
  });

  it("puts the bytes where the reserve named, as the type it named, then settles them", async () => {
    const cloud = cloudOf({});
    await uploadBlob(cloud.transport, FILE);
    assert.deepStrictEqual(cloud.asked, [RESERVE, "PUT /store/upload-1", SETTLE]);
    assert.deepStrictEqual(cloud.stored, [{ bytes: FILE.bytes, type: FILE.mime }]);
  });

  it("sends a store elsewhere the bytes with none of the session's credentials", async () => {
    const cloud = cloudOf({
      reserve: () => ({ ...TO_THE_STORE, url: "https://store.example/put?signature=s" }),
    });

    const sent: Request[] = [];

    elsewhere.use(
      http.put("https://store.example/put", ({ request }) => {
        sent.push(request);

        return new HttpResponse(null, { status: 200 });
      }),
    );

    const signed: V1Transport = {
      fetch: async (request) => {
        const headers = new Headers(request.headers);
        headers.set("authorization", "Bearer session");

        return await cloud.transport.fetch(new Request(request, { headers }));
      },
      origin: ORIGIN,
    };

    await uploadBlob(signed, FILE);
    assert.deepStrictEqual(cloud.asked, [RESERVE, SETTLE]);
    const [put] = sent;
    assert.strictEqual(put?.url, "https://store.example/put?signature=s");
    assert.strictEqual(put?.method, "PUT");
    assert.strictEqual(put?.credentials, "omit");
    assert.strictEqual(put?.headers.get("authorization"), null);
    assert.strictEqual(put?.headers.get("content-type"), FILE.mime);
  });

  it("throws the refusal a settle declared, as a call's link does", async () => {
    for (const refusal of [
      new BlobMismatchError(),
      new QuotaError({ data: { bytesCap: 10, bytesUsed: 10 } }),
    ]) {
      const cloud = cloudOf({
        settle: () => {
          throw refusal;
        },
      });

      await assert.rejects(
        uploadBlob(cloud.transport, FILE),
        {
          code: refusal.code,
          data: refusal.data,
          defined: true,
          message: refusal.message,
        },
        refusal.code,
      );
    }
  });

  it("reads a store that refused the bytes, or no answer, as no refusal, and settles nothing", async () => {
    for (const store of [
      () => new Response("expired", { status: 403 }),
      () => new Response(null, { status: 400 }),
      () => {
        throw new TypeError("Failed to fetch");
      },
    ]) {
      const cloud = cloudOf({ store });
      await assert.rejects(
        uploadBlob(cloud.transport, FILE),
        (thrown: Error) => sharedFailure(thrown)?.kind === "unreachable",
      );
      assert.ok(!cloud.asked.includes(SETTLE));
    }
  });

  it("waits out each busy answer that names its wait, sending the call again, and lands", async () => {
    const cloud = cloudOf({ busy: spentMinute("0") });
    await uploadBlob(cloud.transport, FILE);
    assert.deepStrictEqual(cloud.asked, [RESERVE, RESERVE, "PUT /store/upload-1", SETTLE, SETTLE]);
  });

  it("throws a busy answer that names no wait, as a budget to wait out", async () => {
    const cloud = cloudOf({ busy: spentMinute(null) });
    await assert.rejects(
      uploadBlob(cloud.transport, FILE),
      (thrown: Error) => sharedFailure(thrown)?.kind === "busy",
    );
    assert.deepStrictEqual(cloud.asked, [RESERVE]);
  });

  it("tells the hook a sign-in it ended", async () => {
    const ended: SessionEnd[] = [];

    const cloud = cloudOf({
      reserve: () => {
        throw new ClientOutdatedError();
      },
    });

    await assert.rejects(
      uploadBlob(cloud.transport, FILE, (end) => {
        ended.push(end);
      }),
      { code: "CLIENT_OUTDATED", defined: true },
    );
    assert.deepStrictEqual(ended, ["outdated"]);
  });
});

const defined = (code: string, message = code) =>
  createORPCErrorFromJson({ code, data: undefined, defined: true, message });

const undeclared = (code: string) =>
  createORPCErrorFromJson({ code, data: undefined, defined: false, message: code });

describe(sessionEndOf.name, () => {
  it("ends the sign-in on a signed-out, deleted or outdated one, and on nothing else", () => {
    assert.strictEqual(sessionEndOf(defined("UNAUTHORIZED")), "signed-out");
    assert.strictEqual(sessionEndOf(defined("GONE")), "gone");
    assert.strictEqual(sessionEndOf(defined("CLIENT_OUTDATED")), "outdated");
    assert.strictEqual(sessionEndOf(defined("INVALID_CREDENTIALS")), null);
    assert.strictEqual(sessionEndOf(new Error("offline")), null);
  });
});

const WAITS_FOR_CONNECTION = { for: "connection", kind: "wait" } as const;

describe(outcomeOf.name, () => {
  it("answers what the call did", async () => {
    assert.deepStrictEqual(await outcomeOf(async () => "the answer"), {
      answer: "the answer",
      kind: "answered",
    });
  });

  it("reads every miss one way: a later try may pass, no resend does, or the account is gone", async () => {
    const misses: readonly (readonly [string, unknown, CallOutcome<never>])[] = [
      ["a session the cloud ended", defined("UNAUTHORIZED"), { for: "sign-in", kind: "wait" }],
      ["a build too old", defined("CLIENT_OUTDATED"), { for: "update", kind: "wait" }],
      ["the cloud's budget", defined("TOO_MANY_REQUESTS"), WAITS_FOR_CONNECTION],
      ["no connection", new TypeError("Failed to fetch"), WAITS_FOR_CONNECTION],
      ["the call's deadline", new DOMException("timed out", "TimeoutError"), WAITS_FOR_CONNECTION],
      ["a fault of the cloud's", undeclared("INTERNAL_SERVER_ERROR"), WAITS_FOR_CONNECTION],
      ["a throw that is no error", "offline", WAITS_FOR_CONNECTION],
      ["the account deleted", defined("GONE"), { kind: "gone" }],
      [
        "a refusal of the call's own, in its words",
        defined("QUOTA", "Your workspace is full."),
        { code: "QUOTA", kind: "refused", message: "Your workspace is full." },
      ],
      [
        "a refusal that says nothing",
        defined("CONFLICT", ""),
        { code: "CONFLICT", kind: "refused", message: CHANGE_REFUSED },
      ],
      [
        "input the cloud refused",
        undeclared("BAD_REQUEST"),
        { code: "BAD_REQUEST", kind: "refused", message: CHANGE_REFUSED },
      ],
    ];

    for (const [met, thrown, outcome] of misses) {
      assert.deepStrictEqual(
        await outcomeOf(async () => {
          throw thrown;
        }),
        outcome,
        met,
      );
    }
  });

  it("reads a file's upload as any call, the sha its answer", async () => {
    const sent = async (script: Script) =>
      await outcomeOf(async () => {
        await uploadBlob(cloudOf(script).transport, FILE);

        return FILE.sha;
      });

    assert.deepStrictEqual(await sent({}), { answer: FILE.sha, kind: "answered" });
    assert.deepStrictEqual(
      await sent({
        settle: () => {
          throw new BlobMismatchError();
        },
      }),
      {
        code: "BAD_REQUEST",
        kind: "refused",
        message: "This file changed on this device before it was sent.",
      },
    );
    assert.deepStrictEqual(
      await sent({ store: () => new Response(null, { status: 403 }) }),
      WAITS_FOR_CONNECTION,
    );
  });
});
