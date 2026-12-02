import { COMMAND_CLIENT_ID, COMMAND_DEVICE_PATH } from "@repo/contract/command-sign-in";
import { deviceCode as deviceCodes } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import {
  authFetch,
  authPost,
  ORIGIN,
  sessionOf,
  signUpUser,
} from "../test-support/auth-requests.test-utils.ts";
import { listSessionDevices } from "./session-devices.ts";

const COMMAND_USER_AGENT = "inteligir-command/0.7.0 (Macintosh)";

const askedSchema = z.object({
  device_code: z.string(),
  interval: z.number(),
  user_code: z.string(),
  verification_uri: z.string(),
  verification_uri_complete: z.string(),
});

const grantedSchema = z.object({ access_token: z.string(), token_type: z.string() });

const refusedSchema = z.looseObject({ error: z.string() });

const askedCode = async () => {
  const response = await askCode(COMMAND_CLIENT_ID);

  return askedSchema.parse(await response.json());
};

const grantedBearer = async (deviceCode: string) => {
  const response = await pollToken(deviceCode);

  return grantedSchema.parse(await response.json()).access_token;
};

const askCode = async (clientId: string) =>
  await authFetch("/device/code", {
    body: new URLSearchParams({ client_id: clientId }).toString(),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    method: "POST",
  });

const pollToken = async (deviceCode: string) =>
  await authFetch("/device/token", {
    body: JSON.stringify({
      client_id: COMMAND_CLIENT_ID,
      device_code: deviceCode,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    }),
    headers: {
      "content-type": "application/json",
      "user-agent": COMMAND_USER_AGENT,
    },
    method: "POST",
  });

const approve = async (cookie: string, userCode: string) => {
  const claimed = await authFetch(`/device?user_code=${encodeURIComponent(userCode)}`, {
    headers: { cookie },
  });

  assert.strictEqual(claimed.status, 200);

  return await authPost("/device/approve", { cookie, origin: ORIGIN }, { userCode });
};

dbSuite("the command's sign-in", () => {
  describe("asking for a code", () => {
    it("sends the person to the site's device page with the code filled in", async () => {
      const response = await askCode(COMMAND_CLIENT_ID);
      assert.strictEqual(response.status, 200);
      const asked = askedSchema.parse(await response.json());

      assert.strictEqual(new URL(asked.verification_uri).pathname, COMMAND_DEVICE_PATH);
      assert.strictEqual(
        new URL(asked.verification_uri_complete).searchParams.get("user_code"),
        asked.user_code,
      );
      assert.strictEqual(asked.interval, 5);
    });

    it("refuses any client but the command", async () => {
      const response = await askCode("someone-else");

      assert.strictEqual(response.status, 400);
      assert.strictEqual(refusedSchema.parse(await response.json()).error, "invalid_client");
    });
  });

  it("waits until the person allows it, then hands back a bearer `/v1` reads", async () => {
    const { cookie } = await signUpUser(`command-${crypto.randomUUID()}@example.test`);
    const asked = await askedCode();

    const waiting = await pollToken(asked.device_code);
    assert.strictEqual(waiting.status, 400);
    assert.strictEqual(refusedSchema.parse(await waiting.json()).error, "authorization_pending");

    const approved = await approve(cookie, asked.user_code);
    assert.strictEqual(approved.status, 200);
    await db
      .update(deviceCodes)
      .set({ lastPolledAt: new Date(Date.now() - 60_000) })
      .where(eq(deviceCodes.deviceCode, asked.device_code));

    const granted = await pollToken(asked.device_code);
    assert.strictEqual(granted.status, 200);
    const { access_token: bearer, token_type: type } = grantedSchema.parse(await granted.json());
    assert.strictEqual(type, "Bearer");

    const signedIn = await sessionOf({ authorization: `Bearer ${bearer}` });
    const person = await sessionOf({ cookie });
    assert.strictEqual(signedIn?.user.id, person?.user.id);

    const devices = await listSessionDevices(person?.user.id ?? "", person?.session.id ?? "");
    assert.ok(devices.map(({ name }) => name).includes("The inteligir command on Mac"));
  });

  it("hands back nothing a bearer reads before it is signed", async () => {
    const { cookie } = await signUpUser(`command-${crypto.randomUUID()}@example.test`);
    const asked = await askedCode();
    await approve(cookie, asked.user_code);
    const bearer = await grantedBearer(asked.device_code);
    const unsigned = decodeURIComponent(bearer).split(".")[0] ?? "";

    assert.strictEqual(await sessionOf({ authorization: `Bearer ${unsigned}` }), null);
  });

  it("gives a denied code no bearer", async () => {
    const { cookie } = await signUpUser(`command-${crypto.randomUUID()}@example.test`);
    const asked = await askedCode();
    await authFetch(`/device?user_code=${encodeURIComponent(asked.user_code)}`, {
      headers: { cookie },
    });

    const denied = await authPost(
      "/device/deny",
      { cookie, origin: ORIGIN },
      { userCode: asked.user_code },
    );

    assert.strictEqual(denied.status, 200);

    const polled = await pollToken(asked.device_code);
    assert.strictEqual(polled.status, 400);
    assert.strictEqual(refusedSchema.parse(await polled.json()).error, "access_denied");
  });
});
