import { fileSha } from "@repo/contract/workspace/file-sha";
import { sharedFailure } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import { refusalResponse } from "@repo/contract/test-support/refusal-response.test-utils";
import {
  AccountGoneError,
  ClientOutdatedError,
  QuotaError,
  UnauthorizedError,
} from "@repo/contract/rpc/v1-errors";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { uploadFile } from "./workspace-files.ts";
import type { FileCloud } from "./workspace-files.ts";

const pageCloud = (transport: V1Transport) => {
  const ended: SessionEnd[] = [];

  const cloud: FileCloud = {
    ...transport,
    onSessionEnd: (end) => {
      ended.push(end);
    },
  };

  return { cloud, ended };
};

const answering = (answer: () => Response) =>
  pageCloud({
    fetch: async () => await Promise.resolve(answer()),
    origin: "https://workspace.test",
  });

const upload = async (cloud: FileCloud) =>
  await uploadFile(cloud, new Uint8Array([1, 2, 3]), "image/png");

describe("a file sent up from the page", () => {
  it("goes under the sha every other host spells for its bytes", async () => {
    const fake = createFakeWorkspace();
    const { cloud } = pageCloud(fake.device("page").transport);
    const bytes = Uint8Array.from({ length: 1024 * 1024 + 7 }, (_, at) => (at * 31) % 251);
    assert.strictEqual(await uploadFile(cloud, bytes, "image/png"), fileSha(bytes));
    assert.deepStrictEqual(fake.uploads, [fileSha(bytes)]);
  });

  for (const [end, refusal] of [
    ["signed-out", new UnauthorizedError()],
    ["gone", new AccountGoneError()],
    ["outdated", new ClientOutdatedError()],
  ] as const) {
    it(`ends the page's session as ${end} on the refusal that says so, as the wire's calls do`, async () => {
      const { cloud, ended } = answering(() => refusalResponse(refusal));
      await assert.rejects(upload(cloud), { code: refusal.code, defined: true });
      assert.deepStrictEqual(ended, [end]);
    });
  }

  it("ends nothing on a refusal of the file or a fault of the cloud's, and a refusal says why", async () => {
    const full = answering(() =>
      refusalResponse(new QuotaError({ data: { bytesCap: 1, bytesUsed: 1 } })),
    );

    await assert.rejects(upload(full.cloud), {
      code: "QUOTA",
      defined: true,
      message: "Your workspace is full.",
    });
    const down = answering(() => new Response(null, { status: 503 }));
    await assert.rejects(
      upload(down.cloud),
      (thrown: Error) => sharedFailure(thrown)?.kind === "unreachable",
    );
    assert.deepStrictEqual([...full.ended, ...down.ended], []);
  });
});
