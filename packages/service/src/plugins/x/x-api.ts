import type { XApp } from "@repo/contract/plugins/plugins-schema";
import {
  createAuthorizationURL,
  refreshAccessToken,
  validateAuthorizationCode,
} from "better-auth/oauth2";
import type { OAuth2Tokens } from "better-auth/oauth2";
import { z } from "zod";

import { env } from "../../env.ts";
import { xPostSchema } from "./x-bookmark.ts";
import { PluginRefusalError } from "../plugin-refusal-error.ts";

const STAND_IN = env.VERCEL === undefined ? env.X_STAND_IN : undefined;
const SITE = STAND_IN ?? "https://x.com";
const API = `${STAND_IN ?? "https://api.x.com"}/2`;
const TOKEN_URL = `${API}/oauth2/token`;

const SCOPES = ["bookmark.read", "tweet.read", "users.read", "offline.access"];

const DEADLINE_MS = 20_000;

const REFUSALS: ReadonlyMap<number, string> = new Map([
  [402, "Your X developer account is out of credits. Add some at console.x.com."],
  [403, "X refused. Check at console.x.com that the app may read and has credits."],
  [429, "X asked this site to slow down. It tries again within the hour."],
]);

const NO_ANSWER = "X didn't answer. This site tries again within the hour.";

export const xTokensSchema = z.object({
  accessToken: z.string(),
  expiresAt: z.number(),
  refreshToken: z.string(),
});

const HOUR_MS = 60 * 60 * 1000;

const tokensOf = ({ accessToken, accessTokenExpiresAt, refreshToken }: OAuth2Tokens) =>
  xTokensSchema.parse({
    accessToken,
    expiresAt: accessTokenExpiresAt?.getTime() ?? Date.now() + HOUR_MS,
    refreshToken,
  });

const answerSchema = z.object({ status: z.number() });

const signedOutBy = (cause: unknown) =>
  new PluginRefusalError("X no longer lets this site in.", { cause, signedOut: true });

const refusalFor = (status: number | null, cause: unknown) =>
  new PluginRefusalError(REFUSALS.get(status ?? 0) ?? NO_ANSWER, { cause });

const TURNED_DOWN: ReadonlySet<number | null> = new Set([400, 401]);

const statusOf = (cause: unknown) => {
  const answer = answerSchema.safeParse(cause);

  return answer.success ? answer.data.status : null;
};

interface Asking {
  readonly app: XApp;
  readonly callbackUrl: string;
  readonly codeVerifier: string;
}

/** The page at X where the owner lets this site in. */
export const xAuthorizeUrl = async (state: string, { app, callbackUrl, codeVerifier }: Asking) => {
  const url = await createAuthorizationURL({
    authorizationEndpoint: `${SITE}/i/oauth2/authorize`,
    codeVerifier,
    id: "x",
    options: app,
    redirectURI: callbackUrl,
    scopes: SCOPES,
    state,
  });

  return url.href;
};

export const exchangeXCode = async (code: string, { app, callbackUrl, codeVerifier }: Asking) => {
  try {
    return tokensOf(
      await validateAuthorizationCode({
        authentication: "basic",
        code,
        codeVerifier,
        options: app,
        redirectURI: callbackUrl,
        tokenEndpoint: TOKEN_URL,
      }),
    );
  } catch (error) {
    const status = statusOf(error);

    throw TURNED_DOWN.has(status)
      ? new PluginRefusalError(
          "X didn't accept the app's client ID and secret. Remove it here, then set it up again.",
          { cause: error },
        )
      : refusalFor(status, error);
  }
};

export const refreshXTokens = async (app: XApp, refreshToken: string) => {
  try {
    return tokensOf(
      await refreshAccessToken({
        authentication: "basic",
        options: app,
        refreshToken,
        tokenEndpoint: TOKEN_URL,
      }),
    );
  } catch (error) {
    const status = statusOf(error);

    throw TURNED_DOWN.has(status) ? signedOutBy(error) : refusalFor(status, error);
  }
};

/** Has X forget a sign-in. Says nothing when it can't: the site forgets it either way. */
export const revokeXToken = async (app: XApp, token: string) => {
  const basic = Buffer.from(
    `${encodeURIComponent(app.clientId)}:${encodeURIComponent(app.clientSecret)}`,
  ).toString("base64");

  await Promise.allSettled([
    fetch(`${API}/oauth2/revoke`, {
      body: new URLSearchParams({ token }),
      headers: { authorization: `Basic ${basic}` },
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(DEADLINE_MS),
    }),
  ]);
};

const read = async <T>(accessToken: string, path: string, schema: z.ZodType<T>) => {
  const answered = async () => {
    try {
      const response = await fetch(`${API}${path}`, {
        headers: { authorization: `Bearer ${accessToken}` },
        redirect: "error",
        signal: AbortSignal.timeout(DEADLINE_MS),
      });

      return { body: response.ok ? schema.parse(await response.json()) : null, response };
    } catch (error) {
      throw new PluginRefusalError(NO_ANSWER, { cause: error });
    }
  };

  const { body, response } = await answered();

  if (body === null) {
    const cause = new Error(`X answered ${String(response.status)}`);

    throw response.status === 401 ? signedOutBy(cause) : refusalFor(response.status, cause);
  }

  return body;
};

const meSchema = z.object({ data: z.object({ id: z.string(), username: z.string() }) });

export const readXAccount = async (accessToken: string) => {
  const { data } = await read(accessToken, "/users/me", meSchema);

  return data;
};

const bookmarksSchema = z.object({
  data: z.array(xPostSchema).default([]),
  includes: z
    .object({
      media: z
        .array(
          z.object({
            alt_text: z.string().optional(),
            media_key: z.string(),
            preview_image_url: z.string().optional(),
            url: z.string().optional(),
          }),
        )
        .default([]),
    })
    .default({ media: [] }),
  meta: z.object({ next_token: z.string().optional() }).default({}),
});

interface BookmarksAsk {
  readonly accessToken: string;
  readonly count: number;
  readonly next: string | undefined;
  readonly userId: string;
}

/** One page of an account's bookmarks, the last made first. X answers the newest 800 in all. */
export const readXBookmarks = async ({ accessToken, count, next, userId }: BookmarksAsk) => {
  // WARNING: each post answered is paid for, and an author costs ten times as much, so none is asked for.
  const query = new URLSearchParams({
    expansions: "attachments.media_keys",
    max_results: String(count),
    "media.fields": "alt_text,preview_image_url,url",
    "post.fields": "article,attachments,created_at,entities,note_post",
  });

  if (next !== undefined) {
    query.set("pagination_token", next);
  }

  return await read(
    accessToken,
    `/users/${encodeURIComponent(userId)}/bookmarks?${query.toString()}`,
    bookmarksSchema,
  );
};

export type XBookmarksPage = Awaited<ReturnType<typeof readXBookmarks>>;
