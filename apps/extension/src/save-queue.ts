import { browser } from "wxt/browser";
import { z } from "zod";

import { readConnection } from "./connection.ts";
import { sendPage } from "./site.ts";

export const SEND_ALARM = "send";

const RETRY_MIN_MS = 60_000;
const RETRY_MAX_MS = 60 * 60_000;

/** Longer than one save may take, for a worker the browser ended halfway. */
const LOST_MS = 5 * 60_000;

const PREFIX = "save:";

const saveSchema = z.object({
  /** The page as the browser shows it, or null for a link that wasn't open. */
  html: z.string().nullable(),
  id: z.string(),
  /** What the site said last, while the save is still here. */
  problem: z.string().nullable(),
  /** The site won't take it as it is, so it waits for the person. */
  refused: z.boolean(),
  savedAt: z.iso.datetime(),
  title: z.string(),
  url: z.string(),
});

export type Save = z.infer<typeof saveSchema>;

export type Outcome =
  | { readonly kind: "saved"; readonly created: boolean }
  | { readonly kind: "waiting"; readonly why: string }
  | { readonly kind: "not-connected" }
  | { readonly kind: "refused"; readonly why: string };

export const keepSave = async (save: Save) => {
  await browser.storage.local.set({ [`${PREFIX}${save.id}`]: save });
};

export const discardSave = async (id: string) => {
  await browser.storage.local.remove(`${PREFIX}${id}`);
};

/** The saves the site hasn't taken yet, the oldest first. */
export const heldSaves = async () => {
  const stored = await browser.storage.local.get(null);

  return Object.entries(stored)
    .flatMap(([key, value]) => {
      const save = key.startsWith(PREFIX) ? saveSchema.safeParse(value) : null;

      return save?.success === true ? [save.data] : [];
    })
    .toSorted((a, b) => a.savedAt.localeCompare(b.savedAt));
};

const sendIn = async (ms: number) => {
  await browser.alarms.create(SEND_ALARM, { when: Date.now() + ms });
};

/** Has the worker send what is held. */
export const sendSoon = async () => {
  await sendIn(0);
};

const deliver = async (id: string): Promise<Outcome | null> => {
  const held = await heldSaves();
  const save = held.find((one) => one.id === id);

  if (save === undefined) {
    return null;
  }

  const connection = await readConnection();

  if (connection === null) {
    return { kind: "not-connected" };
  }

  const { html, savedAt, title, url } = save;

  // The page's own title is in its HTML, where the site reads it better than a tab shows it.
  const answer = await sendPage(
    connection,
    html === null ? { savedAt, title, url } : { html, savedAt, url },
  );

  switch (answer.kind) {
    case "saved": {
      await discardSave(id);

      return answer;
    }

    case "later": {
      await keepSave({ ...save, problem: answer.why });

      return { kind: "waiting", why: answer.why };
    }

    case "wrong-key": {
      await keepSave({ ...save, problem: "Your site refused the key." });

      return { kind: "not-connected" };
    }

    case "too-large": {
      if (html !== null) {
        await keepSave({ ...save, html: null });

        return await deliver(id);
      }

      await keepSave({ ...save, problem: "It is too large.", refused: true });

      return { kind: "refused", why: "It is too large." };
    }

    case "refused": {
      await keepSave({ ...save, problem: answer.why, refused: true });

      return answer;
    }

    default: {
      throw new Error(`unexpected ${String(answer satisfies never)}`);
    }
  }
};

let last: Promise<unknown> = Promise.resolve();

/** One save at a time: the site takes them in turn anyway. */
const inTurn = async <T>(job: () => Promise<T>) => {
  const before = last;

  const turn = (async () => {
    await before.catch(() => null);

    return await job();
  })();

  last = turn;

  return await turn;
};

/** Waits again as long as the newest save has waited, so a site that is off isn't asked all day. */
const sendLater = async () => {
  const held = await heldSaves();
  const newest = held.findLast(({ refused }) => !refused);

  await (newest === undefined
    ? browser.alarms.clear(SEND_ALARM)
    : sendIn(
        Math.min(Math.max(Date.now() - Date.parse(newest.savedAt), RETRY_MIN_MS), RETRY_MAX_MS),
      ));
};

export const sendHeld = async () => {
  await sendIn(LOST_MS);

  await inTurn(async () => {
    for (const { id, refused } of await heldSaves()) {
      const outcome = refused ? null : await deliver(id);

      if (outcome?.kind === "waiting" || outcome?.kind === "not-connected") {
        break;
      }
    }
  });

  await sendLater();
};

/** Keeps the save before it is sent, so closing the browser loses nothing. */
export const save = async (page: Pick<Save, "html" | "title" | "url">): Promise<Outcome> => {
  const id = crypto.randomUUID();

  await keepSave({
    ...page,
    id,
    problem: null,
    refused: false,
    savedAt: new Date().toISOString(),
  });

  await sendIn(LOST_MS);

  // Gone from here means that another pass has sent it.
  const outcome = (await inTurn(async () => await deliver(id))) ?? { created: true, kind: "saved" };

  const held = await heldSaves();

  // The site takes saves again, so what waited goes too.
  await (outcome.kind === "saved" && held.some(({ refused }) => !refused)
    ? sendSoon()
    : sendLater());

  return outcome;
};
