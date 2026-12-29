import { randomBytes } from "node:crypto";

import type { XApp } from "@repo/contract/connections/connections-schema";
import { xAppInput } from "@repo/contract/connections/connections-schema";
import { X_CALLBACK_PATH } from "@repo/contract/paths";
import { db } from "@repo/db/drizzle-client";
import { bookmark, connection } from "@repo/db/drizzle-schema";
import { constantTimeEqual, symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { APP_URL } from "../auth/app-url.ts";
import { deriveSecret } from "../auth/site-secret.ts";
import {
  exchangeXCode,
  readXAccount,
  refreshXTokens,
  revokeXToken,
  xAuthorizeUrl,
  xTokensSchema,
} from "./x-api.ts";
import { XRefusalError } from "./x-refusal-error.ts";

const isX = (userId: string) => and(eq(connection.userId, userId), eq(connection.source, "x"));

export const X_CALLBACK_URL = `${APP_URL}${X_CALLBACK_PATH}`;

const secretsSchema = z.object({
  app: xAppInput,
  asked: z.object({ codeVerifier: z.string(), state: z.string(), until: z.number() }).nullable(),
  signIn: xTokensSchema.extend({ userId: z.string() }).nullable(),
});

type XSecrets = z.infer<typeof secretsSchema>;

const sealingKey = async () => await deriveSecret("connections");

const seal = async (secrets: XSecrets) =>
  await symmetricEncrypt({ data: JSON.stringify(secrets), key: await sealingKey() });

const readSecrets = async (userId: string) => {
  const [row] = await db.select({ sealed: connection.sealed }).from(connection).where(isX(userId));

  return row === undefined
    ? null
    : secretsSchema.parse(
        JSON.parse(await symmetricDecrypt({ data: row.sealed, key: await sealingKey() })),
      );
};

const ASKED_FOR_MS = 15 * 60 * 1000;

const randomText = () => randomBytes(32).toString("base64url");

/** Where the owner lets this site in at X. `app` is null to use the one kept, and null comes back without one. */
export const askX = async (userId: string, app: XApp | null) => {
  const kept = await readSecrets(userId);
  const used = app ?? kept?.app;

  if (used === undefined) {
    return null;
  }

  const asked = {
    codeVerifier: randomText(),
    state: randomText(),
    until: Date.now() + ASKED_FOR_MS,
  };

  const sealed = await seal({ app: used, asked, signIn: kept?.signIn ?? null });

  await db
    .insert(connection)
    .values({ sealed, source: "x", userId })
    .onConflictDoUpdate({ set: { sealed }, target: [connection.userId, connection.source] });

  return await xAuthorizeUrl(asked.state, {
    app: used,
    callbackUrl: X_CALLBACK_URL,
    codeVerifier: asked.codeVerifier,
  });
};

/** Keeps why X gave nothing, for the owner. One X signed out is no longer an account to read. */
export const keepXRefusal = async (userId: string, error: XRefusalError) => {
  const { message: problem, signedOut } = error;

  await db
    .update(connection)
    .set(signedOut ? { account: null, problem } : { problem })
    .where(isX(userId));
};

/** Finishes what `askX` began, with what X sent back. False when it is no answer to that. */
export const letInByX = async (userId: string, answer: URLSearchParams) => {
  const secrets = await readSecrets(userId);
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
      throw new XRefusalError(
        "X didn't give this site access. Try again, and approve it on X's page.",
      );
    }

    const tokens = await exchangeXCode(code, {
      app,
      callbackUrl: X_CALLBACK_URL,
      codeVerifier: asked.codeVerifier,
    });

    const { id, username } = await readXAccount(tokens.accessToken);

    await db
      .update(connection)
      .set({
        account: `@${username}`,
        problem: null,
        sealed: await seal({ app, asked: null, signIn: { ...tokens, userId: id } }),
      })
      .where(isX(userId));

    return true;
  } catch (error) {
    if (error instanceof XRefusalError) {
      await keepXRefusal(userId, error);

      return false;
    }

    throw error;
  }
};

export const readXConnection = async (userId: string) => {
  const [row] = await db
    .select({
      account: connection.account,
      checkedAt: connection.checkedAt,
      problem: connection.problem,
    })
    .from(connection)
    .where(isX(userId));

  return row ?? null;
};

const FRESH_FOR_MS = 5 * 60 * 1000;

/** What reads the account's bookmarks now, or null while no account is connected. */
export const xSignIn = async (userId: string) => {
  const known = await readXConnection(userId);
  const secrets = await readSecrets(userId);

  if (known === null || known.account === null || secrets === null || secrets.signIn === null) {
    return null;
  }

  const { app, asked, signIn } = secrets;

  if (signIn.expiresAt > Date.now() + FRESH_FOR_MS) {
    return signIn;
  }

  const renewed = { ...(await refreshXTokens(app, signIn.refreshToken)), userId: signIn.userId };

  // WARNING: X takes a refresh token once, so the new one is kept before anything else can fail.
  await db
    .update(connection)
    .set({ sealed: await seal({ app, asked, signIn: renewed }) })
    .where(isX(userId));

  return renewed;
};

/** Forgets the account, its app and what was found there. Notes in the vault stay. */
export const disconnectX = async (userId: string) => {
  const secrets = await readSecrets(userId);

  await db.transaction(async (tx) => {
    await tx.delete(connection).where(isX(userId));
    await tx.delete(bookmark).where(and(eq(bookmark.userId, userId), eq(bookmark.source, "x")));
  });

  if (secrets !== null && secrets.signIn !== null) {
    await revokeXToken(secrets.app, secrets.signIn.refreshToken);
  }
};
