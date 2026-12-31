import { createClient } from "@tursodatabase/api";
import { fetch as undiciFetch } from "undici";
import { z } from "zod";

import { tursoApiToken, tursoOrg } from "./env.ts";

/**
 * The group of databases at Turso that the site keeps its own in, and where that group is: Virginia,
 * where Vercel runs the site.
 */
export const TURSO_GROUP = { location: "aws-us-east-1", name: "inteligir" };

export const tursoAccess = () => {
  const [org, token] = [tursoOrg(), tursoApiToken()];

  if (org === undefined || token === undefined) {
    throw new Error("Set TURSO_ORG and TURSO_API_TOKEN: the site keeps its databases at Turso.");
  }

  return { org, token };
};

export const tursoDatabases = () => createClient(tursoAccess()).databases;

const TOKEN_LASTS = "2d";

const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

const ANSWER_WITHIN_MS = 10_000;

const answerSchema = z.object({ jwt: z.string() });

const makeToken = async () => {
  const { org, token } = tursoAccess();

  // WARNING: not the global fetch: Next's may never answer while it prerenders, and everyone waits on this one.
  const response = await undiciFetch(
    `https://api.turso.tech/v1/organizations/${org}/groups/${TURSO_GROUP.name}/auth/tokens?expiration=${TOKEN_LASTS}`,
    {
      headers: { authorization: `Bearer ${token}` },
      method: "POST",
      signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
    },
  );

  if (!response.ok) {
    throw new Error(
      `Turso didn't open the group "${TURSO_GROUP.name}" in "${org}": ${response.status} ${await response.text()}. Check TURSO_ORG, TURSO_API_TOKEN and that the group is there.`,
    );
  }

  return answerSchema.parse(await response.json()).jwt;
};

let current: { jwt: Promise<string>; madeAt: number } | undefined;

/**
 * What opens every database in the group. The site has Turso make one that ends in two days, and a
 * new one each day it runs.
 */
export const databaseToken = async () => {
  if (current === undefined || Date.now() - current.madeAt > RENEW_AFTER_MS) {
    current = { jwt: makeToken(), madeAt: Date.now() };
  }

  const asked = current;

  try {
    return await asked.jwt;
  } catch (error) {
    // WARNING: a refusal isn't kept, or one bad moment would close every database until a restart.
    if (current === asked) {
      current = undefined;
    }

    throw error;
  }
};

/** What a client that takes no `fetch` of ours opens the database at `url` with. */
export const credentialsAt = async (url: string) =>
  url.startsWith("file:") ? { url } : { authToken: await databaseToken(), url };
