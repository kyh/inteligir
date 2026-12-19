import { randomUUID } from "node:crypto";

import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { deleteAgentThread, sendToAgent } from "./agent-sessions.ts";
import { admitEveRequest, eveCallerOf } from "./eve-admission.ts";
import { eveOperationId, mintEveToken } from "./eve-token.ts";

const threadOfOwn = async () => {
  const { accountId } = await personalWorkspace();
  const platform = createFakeAgentPlatform();
  const { runtime, settled } = fakeAgentRuntime(platform);
  const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
  await platform.turnsSettled();

  return { accountId, runtime, settled, threadId };
};

dbSuite("the agent's channel admission", () => {
  it("opens a session's own routes to its token, as its thread's account", async () => {
    const { accountId, threadId } = await threadOfOwn();

    const token = await mintEveToken({
      accountId,
      eveSessionId: "sess_A",
      eveSessionNumber: 1,
      threadId,
    });

    const admitted = await admitEveRequest({
      method: "POST",
      operationId: null,
      pathname: "/eve/v1/session/sess_A",
      token,
    });

    assert.strictEqual(admitted.ok, true);
    assert.deepStrictEqual(admitted.ok && eveCallerOf(admitted.principal), {
      accountId,
      eveSessionNumber: 1,
      threadId,
    });

    for (const pathname of ["/eve/v1/session/sess_B", "/eve/v1/session/sess_A/clear"]) {
      assert.partialDeepStrictEqual(
        await admitEveRequest({ method: "POST", operationId: null, pathname, token }),
        { ok: false, status: 403 },
      );
    }
  });

  it("starts a session only under its thread's operation id", async () => {
    const { accountId, threadId } = await threadOfOwn();

    const token = await mintEveToken({
      accountId,
      eveSessionId: null,
      eveSessionNumber: 2,
      threadId,
    });

    const create = { method: "POST", pathname: "/eve/v1/session", token };
    assert.partialDeepStrictEqual(
      await admitEveRequest({ ...create, operationId: eveOperationId(threadId, 2) }),
      { ok: true },
    );
    assert.partialDeepStrictEqual(
      await admitEveRequest({ ...create, operationId: eveOperationId(threadId, 3) }),
      { ok: false, status: 403 },
    );
  });

  it("refuses no token, a forged one, and a deleted thread's but to stop it", async () => {
    const { accountId, runtime, settled, threadId } = await threadOfOwn();
    const request = { method: "POST", operationId: null, pathname: "/eve/v1/session/sess_A" };
    assert.partialDeepStrictEqual(await admitEveRequest({ ...request, token: null }), {
      status: 401,
    });
    assert.partialDeepStrictEqual(await admitEveRequest({ ...request, token: "forged" }), {
      status: 401,
    });

    const token = await mintEveToken({
      accountId,
      eveSessionId: "sess_A",
      eveSessionNumber: 1,
      threadId,
    });

    await deleteAgentThread(runtime, accountId, threadId);
    await settled();
    assert.partialDeepStrictEqual(await admitEveRequest({ ...request, token }), { status: 403 });
    assert.partialDeepStrictEqual(
      await admitEveRequest({ ...request, pathname: "/eve/v1/session/sess_A/cancel", token }),
      { ok: true },
    );
    assert.partialDeepStrictEqual(
      await admitEveRequest({
        ...request,
        token: await mintEveToken({
          accountId: randomUUID(),
          eveSessionId: "sess_A",
          eveSessionNumber: 1,
          threadId,
        }),
      }),
      { status: 403 },
    );
  });
});
