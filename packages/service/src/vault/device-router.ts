import { implement, ORPCError } from "@orpc/server";
import { deviceContract } from "@repo/contract/vault/device-contract";

import { spendAccessKey } from "./access-keys.ts";
import { keepPart, readPart } from "./attachments.ts";
import { readingOverview, turnMeaning } from "../meaning/read-notes.ts";
import { writeTopic } from "../topics/write-topic.ts";
import { changesSince, readFiles, takeChanges } from "./device-sync.ts";
import { relatedNotes, searchNotes } from "./notes.ts";
import { sayRefusals } from "./say-refusals.ts";
import { countFiles } from "./vault-store.ts";

interface DeviceContext {
  readonly headers: Headers;
}

const os = implement(deviceContract)
  .$context<DeviceContext>()
  .use(async ({ context, next }) => {
    const bearer = /^Bearer (?<key>\S+)$/u.exec(context.headers.get("authorization") ?? "");
    const holder = await spendAccessKey("sync", bearer?.groups?.key ?? "");

    if (holder === null) {
      throw new ORPCError("UNAUTHORIZED", {
        message: "This device was disconnected. Connect it again from the dashboard.",
      });
    }

    return await next({ context: { device: holder.name, userId: holder.userId } });
  })
  .use(sayRefusals);

/** What a device with the Obsidian plugin asks. */
export const deviceRouter = {
  about: os.about.handler(async ({ context }) => ({
    device: context.device,
    files: await countFiles(context.userId),
  })),
  changes: os.changes.handler(
    async ({ context, input }) => await changesSince(context.userId, input.after),
  ),
  meaning: {
    overview: os.meaning.overview.handler(
      async ({ context }) => await readingOverview(context.userId),
    ),
    turn: os.meaning.turn.handler(async ({ context, input }) => {
      await turnMeaning(context.userId, input.on);

      return { done: true };
    }),
  },
  notes: {
    related: os.notes.related.handler(
      async ({ context, input }) => await relatedNotes(context.userId, input.path, input.limit),
    ),
    search: os.notes.search.handler(async ({ context, input }) => ({
      hits: await searchNotes(context.userId, input),
    })),
  },
  part: os.part.handler(async ({ context, input }) => {
    const part = await readPart(context.userId, input);

    return { data: part?.toString("base64") ?? null };
  }),
  read: os.read.handler(async ({ context, input }) => ({
    files: await readFiles(context.userId, input.paths),
  })),
  send: os.send.handler(async ({ context, input }) => ({
    files: await takeChanges(context.userId, input.changes),
  })),
  topics: {
    write: os.topics.write.handler(
      async ({ context, input }) => await writeTopic(context.userId, input),
    ),
  },
  upload: os.upload.handler(async ({ context, input }) => {
    const { data, hash, position } = input;
    await keepPart(context.userId, { data: Buffer.from(data, "base64"), hash, position });

    return { done: true };
  }),
};
