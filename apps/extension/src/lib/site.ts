import type { savePageAskSchema } from "@repo/contract/rpc/vault-contract";
import { z } from "zod";

import type { Connection } from "./connection.ts";

/** The site reads the page and fetches its images before it answers, and may first have to wake. */
const DEADLINE_MS = 280_000;

const savedSchema = z.object({ created: z.boolean(), path: z.string() });

const refusalSchema = z.object({ error: z.string() });

/** Statuses a site gives while it can't take a save it may take later. */
const LATER: ReadonlySet<number> = new Set([408, 429, 500, 502, 503, 504]);

export type SiteAnswer =
  | { readonly kind: "saved"; readonly created: boolean }
  | { readonly kind: "later"; readonly why: string }
  | { readonly kind: "wrong-key" }
  | { readonly kind: "too-large" }
  | { readonly kind: "refused"; readonly why: string };

const post = async ({ key, site }: Connection, body: string) =>
  await fetch(new URL("/v1/vault/save", site), {
    body,
    credentials: "omit",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    method: "POST",
    signal: AbortSignal.timeout(DEADLINE_MS),
  });

const jsonOf = async (response: Response) => {
  try {
    const json: unknown = await response.json();

    return json;
  } catch {
    // A page from whatever stands in front of the site.
    return null;
  }
};

export const sendPage = async (
  connection: Connection,
  page: z.input<typeof savePageAskSchema>,
): Promise<SiteAnswer> => {
  let response: Response;

  try {
    response = await post(connection, JSON.stringify(page));
  } catch {
    return { kind: "later", why: "Your site can't be reached." };
  }

  const json = await jsonOf(response);

  if (response.ok) {
    const saved = savedSchema.safeParse(json);

    return saved.success
      ? { created: saved.data.created, kind: "saved" }
      : { kind: "refused", why: "That address isn't an Inteligir site." };
  }

  if (response.status === 401) {
    return { kind: "wrong-key" };
  }

  if (response.status === 413) {
    return { kind: "too-large" };
  }

  const refusal = refusalSchema.safeParse(json);

  const why = refusal.success
    ? refusal.data.error
    : `Your site answered ${String(response.status)}.`;

  return { kind: LATER.has(response.status) ? "later" : "refused", why };
};

/** What is wrong with a connection, or null. */
export const problemWith = async (connection: Connection) => {
  let status: number;

  try {
    // A save of nothing: a good key gets as far as being told that there is no page.
    ({ status } = await post(connection, "{}"));
  } catch {
    return "That address can't be reached.";
  }

  switch (status) {
    case 400: {
      return null;
    }

    case 401: {
      return "That key isn't one of this site's. Make a new one on the site.";
    }

    default: {
      return "That address isn't an Inteligir site.";
    }
  }
};
