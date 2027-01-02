import { z } from "zod";

import { env } from "../../env.ts";
import { PluginRefusalError } from "../plugin-refusal-error.ts";

const STAND_IN = env.VERCEL === undefined ? env.RAINDROP_STAND_IN : undefined;

const API = `${STAND_IN ?? "https://api.raindrop.io"}/rest/v1`;

const DEADLINE_MS = 20_000;

const NO_ANSWER = "Raindrop didn't answer. This site tries again within the hour.";

const SLOW_DOWN = "Raindrop asked this site to slow down. It tries again within the hour.";

const refusalFor = (status: number) => {
  const cause = new Error(`Raindrop answered ${String(status)}`);

  return status === 401 || status === 403
    ? new PluginRefusalError("Raindrop doesn't take this token. Copy the test token again.", {
        cause,
        signedOut: true,
      })
    : new PluginRefusalError(status === 429 ? SLOW_DOWN : NO_ANSWER, { cause });
};

const read = async <T>(token: string, path: string, schema: z.ZodType<T>) => {
  const answered = async () => {
    try {
      const response = await fetch(`${API}${path}`, {
        headers: { authorization: `Bearer ${token}` },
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
    throw refusalFor(response.status);
  }

  return body;
};

const userSchema = z.object({ user: z.object({ fullName: z.string().default("Raindrop") }) });

/** The name of the account a token opens. */
export const readRaindropAccount = async (token: string) => {
  const { user } = await read(token, "/user", userSchema);

  return user.fullName;
};

const raindropsSchema = z.object({
  items: z.array(
    z.object({
      _id: z.number(),
      created: z.iso.datetime({ offset: true }),
      excerpt: z.string().default(""),
      link: z.string(),
      note: z.string().default(""),
      tags: z.array(z.string()).default([]),
      title: z.string().default(""),
    }),
  ),
});

/** The most Raindrop answers at once. */
export const RAINDROPS_A_PAGE = 50;

/** One page of everything an account saved, the last saved first, its trash left out. */
export const readRaindrops = async (token: string, page: number) => {
  const query = new URLSearchParams({
    page: String(page),
    perpage: String(RAINDROPS_A_PAGE),
    sort: "-created",
  });

  const { items } = await read(token, `/raindrops/0?${query.toString()}`, raindropsSchema);

  return items;
};
