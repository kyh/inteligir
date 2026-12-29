import { SYNC_PATH } from "@repo/contract/paths";
import { deviceRouter } from "@repo/service/vault/device-router";
import { RPCHandler } from "@orpc/server/fetch";

import { logUnexpectedErrors } from "#/orpc/log-unexpected-errors.ts";
import { jsonError } from "#/orpc/request.ts";

const handler = new RPCHandler(deviceRouter, {
  clientInterceptors: [logUnexpectedErrors],
});

/** What the Obsidian plugin calls. Each device brings its own key, so no cookie counts here. */
export const POST = async (request: Request) => {
  const { response } = await handler.handle(request, {
    context: { headers: request.headers },
    prefix: SYNC_PATH,
  });

  return response ?? jsonError(404, "NOT_FOUND", "No procedure matches this path.");
};
