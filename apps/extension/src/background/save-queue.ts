import { oneAtATime } from "@repo/client/one-at-a-time";
import { waitingSaves } from "@repo/client/waiting-saves";
import type { KvStorage, WaitingSave } from "@repo/client/waiting-saves";
import { outcomeOf } from "@repo/contract/rpc/call-outcome";
import type { CallOutcome } from "@repo/contract/rpc/call-outcome";
import { browser } from "wxt/browser";
import { z } from "zod";

import { filingSchema, UNFILED } from "../messages.ts";
import type { Filing, HeldSaves } from "../messages.ts";
import type { Cloud, LinkSave, Saved } from "./cloud.ts";
import { forgetConnection, readConnection } from "./connection.ts";
import type { Session, SignIn } from "./sign-in.ts";

export const SEND_ALARM = "send-saves";
const RETRY_MINUTES = 0.5;

const keptSchema = z.strictObject({
  email: z.string().min(1),
  filing: filingSchema.optional(),
  title: z.string(),
  url: z.string().min(1),
});

export type QueuedSave = WaitingSave<z.infer<typeof keptSchema>>;

const storage: KvStorage = {
  getAllKeys: async () => Object.keys(await browser.storage.local.get(null)),
  getItem: async (key) => {
    const held = await browser.storage.local.get(key);
    const text = z.string().safeParse(held[key]);

    return text.success ? text.data : null;
  },
  removeItem: async (key) => {
    await browser.storage.local.remove(key);
  },
  setItem: async (key, value) => {
    await browser.storage.local.set({ [key]: value });
  },
};

const saves = waitingSaves({
  payload: keptSchema,
  prefix: "save:",
  sameSave: (a, b) => a.email === b.email && a.url === b.url,
  storage,
});

export const queuedSaves = saves.list;

export const keepSave = async (save: QueuedSave) => {
  await saves.keep(save, save.payload);
};

export const accountGone = async (email: string) => {
  await saves.clear((save) => save.payload.email === email);
  const held = await readConnection();

  if (held?.email === email) {
    await forgetConnection();
  }
};

export const linkOf = (save: QueuedSave) => {
  const { filing = UNFILED, title, url } = save.payload;

  return {
    id: save.id,
    note: filing.note.trim() === "" ? undefined : filing.note,
    opId: save.opId,
    parent: filing.parentId === null ? undefined : { id: filing.parentId },
    savedAt: save.savedAt,
    tags: filing.tags.length === 0 ? undefined : [...filing.tags],
    title,
    url,
  } satisfies LinkSave;
};

export const filingMissedOn = async (cloud: Cloud, outcome: CallOutcome<Saved>, filing: Filing) => {
  if (
    outcome.kind !== "landed" ||
    outcome.answer.created ||
    (filing.parentId === null && filing.tags.length === 0)
  ) {
    return false;
  }

  const organized = await outcomeOf(
    async () =>
      await cloud.organize({
        addTags: filing.tags.length === 0 ? undefined : [...filing.tags],
        ids: [outcome.answer.item.id],
        parent: filing.parentId === null ? undefined : { id: filing.parentId },
      }),
  );

  return organized.kind !== "landed";
};

const trying = new Set<string>();
let unanswered = 0;

const met = async <T>(save: QueuedSave, outcome: CallOutcome<T>) => {
  if (outcome.kind === "gone") {
    await accountGone(save.payload.email);
  } else if (outcome.kind === "wait" && outcome.for === "connection") {
    unanswered += 1;
  }

  return outcome;
};

const holdAlarm = async () => {
  await browser.alarms.create(SEND_ALARM, { periodInMinutes: RETRY_MINUTES });
};

export const sendKept = async <T>(save: QueuedSave, send: () => Promise<CallOutcome<T>>) => {
  trying.add(save.opId);

  try {
    await keepSave(save);
    await holdAlarm();
    const outcome = await met(save, await send());
    await saves.settle(save.opId, outcome);

    return outcome;
  } finally {
    trying.delete(save.opId);
  }
};

export interface SendDeps {
  readonly cloud: (session: Session) => Cloud;
  readonly signIn: () => Promise<SignIn | null>;
}

type Sender =
  | { readonly kind: "account"; readonly email: string; readonly cloud: Cloud }
  | { readonly kind: "wait"; readonly for: "connection" | "sign-in" };

const senderOf = async (deps: SendDeps) => {
  const signIn = await deps.signIn();

  if (signIn === null) {
    return { for: "connection", kind: "wait" } satisfies Sender;
  }

  return (
    signIn.kind === "signed-in"
      ? { cloud: deps.cloud(signIn.session), email: signIn.session.email, kind: "account" }
      : { for: "sign-in", kind: "wait" }
  ) satisfies Sender;
};

const SKIPPED = { kind: "skipped" } as const;

const sendPass = async (deps: SendDeps) => {
  const before = unanswered;
  let asked: Promise<Sender> | undefined;
  await saves.pass(async (save) => {
    if (trying.has(save.opId)) {
      return SKIPPED;
    }

    asked ??= senderOf(deps);
    const sender = await asked;

    if (sender.kind === "wait") {
      return await met(save, sender);
    }

    if (save.payload.email !== sender.email) {
      return SKIPPED;
    }

    const outcome = await met(
      save,
      await outcomeOf(async () => await sender.cloud.saveLink(linkOf(save))),
    );

    await filingMissedOn(sender.cloud, outcome, save.payload.filing ?? UNFILED);

    return outcome;
  });
  await (unanswered > before || trying.size > 0 ? holdAlarm() : browser.alarms.clear(SEND_ALARM));
};

export const sendQueued = oneAtATime(sendPass);

export const heldSaves = async (email: string) => {
  const all = await saves.list();
  const kept = all.filter(({ payload }) => payload.email === email);

  return {
    refused: kept.flatMap(({ opId, payload, refused }) =>
      refused === null
        ? []
        : [{ message: refused, name: payload.title === "" ? payload.url : payload.title, opId }],
    ),
    waiting: kept.filter(({ refused }) => refused === null).length,
  } satisfies HeldSaves;
};

export const retrySave = saves.retry;

export const discardSave = saves.discard;
