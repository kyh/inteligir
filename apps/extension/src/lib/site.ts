import { SAVE_PATH } from "@repo/contract/paths";
import { savedNoteSchema } from "@repo/contract/vault/vault-schema";
import type { savePageInput } from "@repo/contract/vault/vault-schema";
import { z } from "zod";

import type { Connection } from "./connection.ts";

const DEADLINE_MS = 280_000;

const refusalSchema = z.object({ error: z.string() });

const LATER: ReadonlySet<number> = new Set([408, 429, 500, 502, 503, 504]);

type SiteAnswer =
  | { readonly kind: "saved"; readonly created: boolean }
  | { readonly kind: "later"; readonly why: string }
  | { readonly kind: "wrong-key" }
  | { readonly kind: "too-large" }
  | { readonly kind: "refused"; readonly why: string };

const post = async ({ key, site }: Connection, body: string) =>
  await fetch(new URL(SAVE_PATH, site), {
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
    return null;
  }
};

export const sendPage = async (connection: Connection, page: z.input<typeof savePageInput>) => {
  let response: Response;

  try {
    response = await post(connection, JSON.stringify(page));
  } catch {
    return { kind: "later", why: "Your site can't be reached." } satisfies SiteAnswer;
  }

  const json = await jsonOf(response);

  if (response.ok) {
    const saved = savedNoteSchema.safeParse(json);

    return saved.success
      ? ({ created: saved.data.created, kind: "saved" } satisfies SiteAnswer)
      : ({ kind: "refused", why: "That address isn't an Inteligir site." } satisfies SiteAnswer);
  }

  if (response.status === 401) {
    return { kind: "wrong-key" } satisfies SiteAnswer;
  }

  if (response.status === 413) {
    return { kind: "too-large" } satisfies SiteAnswer;
  }

  const refusal = refusalSchema.safeParse(json);

  const why = refusal.success
    ? refusal.data.error
    : `Your site answered ${String(response.status)}.`;

  return LATER.has(response.status)
    ? ({ kind: "later", why } satisfies SiteAnswer)
    : ({ kind: "refused", why } satisfies SiteAnswer);
};

/** What is wrong with a connection, or null. */
export const problemWith = async (connection: Connection) => {
  let status: number;

  try {
    // WARNING: a save of nothing, so a good key gets as far as being told that there is no page.
    ({ status } = await post(connection, "{}"));
  } catch {
    return "That address can't be reached.";
  }

  switch (status) {
    case 400: {
      return null;
    }

    case 401: {
      return "Your site doesn't know that key. Check that you copied all of it, or make a new one.";
    }

    default: {
      return "That address isn't an Inteligir site.";
    }
  }
};
