import { randomBytes } from "node:crypto";

import type { XApp } from "@repo/contract/plugins/plugins-schema";
import { xAppInput } from "@repo/contract/plugins/plugins-schema";
import { X_CALLBACK_PATH } from "@repo/contract/paths";
import { constantTimeEqual } from "better-auth/crypto";
import { z } from "zod";

import { APP_URL } from "../../auth/app-url.ts";
import {
  forgetConnection,
  keepConnection,
  keepRefusal,
  readConnection,
  readSecrets,
} from "../connection-store.ts";
import { PluginRefusalError } from "../plugin-refusal-error.ts";
import {
  exchangeXCode,
  readXAccount,
  refreshXTokens,
  revokeXToken,
  xAuthorizeUrl,
  xTokensSchema,
} from "./x-api.ts";

export const X_CALLBACK_URL = `${APP_URL}${X_CALLBACK_PATH}`;

const secretsSchema = z.object({
  app: xAppInput,
  asked: z.object({ codeVerifier: z.string(), state: z.string(), until: z.number() }).nullable(),
  signIn: xTokensSchema.extend({ userId: z.string() }).nullable(),
});

const readXSecrets = async (userId: string) => await readSecrets(userId, "x", secretsSchema);

const ASKED_FOR_MS = 15 * 60 * 1000;

const randomText = () => randomBytes(32).toString("base64url");

/** Where the owner lets this site in at X. `app` is null to use the one kept, and null comes back without one. */
export const askX = async (userId: string, app: XApp | null) => {
  const kept = await readXSecrets(userId);
  const used = app ?? kept?.app;

  if (used === undefined) {
    return null;
  }

  const asked = {
    codeVerifier: randomText(),
    state: randomText(),
    until: Date.now() + ASKED_FOR_MS,
  };

  await keepConnection(userId, "x", { app: used, asked, signIn: kept?.signIn ?? null });

  return await xAuthorizeUrl(asked.state, {
    app: used,
    callbackUrl: X_CALLBACK_URL,
    codeVerifier: asked.codeVerifier,
  });
};

/** Finishes what `askX` began, with what X sent back. False when it is no answer to that. */
export const letInByX = async (userId: string, answer: URLSearchParams) => {
  const secrets = await readXSecrets(userId);
  const asked = secrets?.asked ?? null;

  if (
    secrets === null ||
    asked === null ||
    asked.until < Date.now() ||
    !constantTimeEqual(asked.state, answer.get("state") ?? "")
  ) {
    return false;
  }

  const { app } = secrets;
  const code = answer.get("code");

  try {
    if (code === null) {
      throw new PluginRefusalError(
        "X didn't give this site access. Try again, and approve it on X's page.",
      );
    }

    const tokens = await exchangeXCode(code, {
      app,
      callbackUrl: X_CALLBACK_URL,
      codeVerifier: asked.codeVerifier,
    });

    const { id, username } = await readXAccount(tokens.accessToken);

    await keepConnection(
      userId,
      "x",
      { app, asked: null, signIn: { ...tokens, userId: id } },
      { account: `@${username}`, problem: null },
    );

    return true;
  } catch (error) {
    if (error instanceof PluginRefusalError) {
      await keepRefusal(userId, "x", error);

      return false;
    }

    throw error;
  }
};

const FRESH_FOR_MS = 5 * 60 * 1000;

/** What reads the account's bookmarks now, or null while no account is connected. */
export const xSignIn = async (userId: string) => {
  const known = await readConnection(userId, "x");
  const secrets = await readXSecrets(userId);

  if (known === null || known.account === null || secrets === null || secrets.signIn === null) {
    return null;
  }

  const { app, asked, signIn } = secrets;

  if (signIn.expiresAt > Date.now() + FRESH_FOR_MS) {
    return signIn;
  }

  const renewed = { ...(await refreshXTokens(app, signIn.refreshToken)), userId: signIn.userId };

  // WARNING: X takes a refresh token once, so the new one is kept before anything else can fail.
  await keepConnection(userId, "x", { app, asked, signIn: renewed });

  return renewed;
};

/** Forgets the account and its app, here and at X. */
export const disconnectX = async (userId: string) => {
  const secrets = await readXSecrets(userId);
  await forgetConnection(userId, "x");

  if (secrets !== null && secrets.signIn !== null) {
    await revokeXToken(secrets.app, secrets.signIn.refreshToken);
  }
};
