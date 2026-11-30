import { COMMAND_CLIENT_ID, COMMAND_DEVICE_PATH } from "@repo/contract/command-sign-in";
import { deviceCode as deviceCodes } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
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

  expect(claimed.status).toBe(200);

  return await authPost("/device/approve", { cookie, origin: ORIGIN }, { userCode });
};

dbSuite("the command's sign-in", () => {
  describe("asking for a code", () => {
    it("sends the person to the site's device page with the code filled in", async () => {
      const response = await askCode(COMMAND_CLIENT_ID);
      expect(response.status).toBe(200);
      const asked = askedSchema.parse(await response.json());

      expect(new URL(asked.verification_uri).pathname).toBe(COMMAND_DEVICE_PATH);
      expect(new URL(asked.verification_uri_complete).searchParams.get("user_code")).toBe(
        asked.user_code,
      );
      expect(asked.interval).toBe(5);
    });

    it("refuses any client but the command", async () => {
      const response = await askCode("someone-else");

      expect(response.status).toBe(400);
      expect(refusedSchema.parse(await response.json()).error).toBe("invalid_client");
    });
  });

  it("waits until the person allows it, then hands back a bearer `/v1` reads", async () => {
    const { cookie } = await signUpUser(`command-${crypto.randomUUID()}@example.test`);
    const asked = await askedCode();

    const waiting = await pollToken(asked.device_code);
    expect(waiting.status).toBe(400);
    expect(refusedSchema.parse(await waiting.json()).error).toBe("authorization_pending");

    const approved = await approve(cookie, asked.user_code);
    expect(approved.status).toBe(200);
    await db
      .update(deviceCodes)
      .set({ lastPolledAt: new Date(Date.now() - 60_000) })
      .where(eq(deviceCodes.deviceCode, asked.device_code));

    const granted = await pollToken(asked.device_code);
    expect(granted.status).toBe(200);
    const { access_token: bearer, token_type: type } = grantedSchema.parse(await granted.json());
    expect(type).toBe("Bearer");

    const signedIn = await sessionOf({ authorization: `Bearer ${bearer}` });
    const person = await sessionOf({ cookie });
    expect(signedIn?.user.id).toBe(person?.user.id);

    const devices = await listSessionDevices(person?.user.id ?? "", person?.session.id ?? "");
    expect(devices.map(({ name }) => name)).toContain("The inteligir command on Mac");
  });

  it("hands back nothing a bearer reads before it is signed", async () => {
    const { cookie } = await signUpUser(`command-${crypto.randomUUID()}@example.test`);
    const asked = await askedCode();
    await approve(cookie, asked.user_code);
    const bearer = await grantedBearer(asked.device_code);
    const unsigned = decodeURIComponent(bearer).split(".")[0] ?? "";

    expect(await sessionOf({ authorization: `Bearer ${unsigned}` })).toBeNull();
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

    expect(denied.status).toBe(200);

    const polled = await pollToken(asked.device_code);
    expect(polled.status).toBe(400);
    expect(refusedSchema.parse(await polled.json()).error).toBe("access_denied");
  });
});
