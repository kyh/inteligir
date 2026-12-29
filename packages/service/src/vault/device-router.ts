import { implement, ORPCError } from "@orpc/server";
import { deviceContract } from "@repo/contract/vault/device-contract";

import { spendAccessKey } from "./access-keys.ts";
import { changesSince, readFiles, takeChanges } from "./device-sync.ts";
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
  read: os.read.handler(async ({ context, input }) => ({
    files: await readFiles(context.userId, input.paths),
  })),
  send: os.send.handler(async ({ context, input }) => ({
    files: await takeChanges(context.userId, input.changes),
  })),
};
