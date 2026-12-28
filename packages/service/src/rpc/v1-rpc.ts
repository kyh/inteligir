import { COMMON_ERROR_STATUSES } from "@orpc/client";
import { V1_RPC_PATH } from "@repo/contract/paths";
import { UnauthorizedError } from "@repo/contract/rpc/v1-errors";
import { onError, ORPCError, RPCSerializer } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { RequestLimitHandlerPlugin } from "@orpc/server/plugins";

import { readSession } from "../auth/auth.ts";
import { logUnhandled } from "../log.ts";
import { FUNCTION_MAX_BODY_BYTES } from "../request-body.ts";
import { os } from "./orpc.ts";
import { logRpcFailure } from "./rpc-log.ts";
import { vaultRouter } from "./vault-router.ts";

const handler = new RPCHandler(os.router({ vault: vaultRouter }), {
  interceptors: [
    onError((cause, { path }) => {
      logRpcFailure("v1-rpc-failed", path, cause);
    }),
  ],
  plugins: [new RequestLimitHandlerPlugin({ maxBodySize: FUNCTION_MAX_BODY_BYTES })],
});

const serializer = new RPCSerializer();

const refusal = (error: ORPCError<string, unknown>, status: number, defined: boolean) =>
  Response.json(serializer.serialize({ ...error.toJSON(), defined }), { status });

/** The page's calls. Only the site's own page, with its owner signed in, gets past here. */
export const handleV1Rpc = async (request: Request) => {
  try {
    const samePage = request.headers.get("sec-fetch-site") === "same-origin";

    if (!samePage || (await readSession(request.headers)) === null) {
      return refusal(new UnauthorizedError(), COMMON_ERROR_STATUSES.UNAUTHORIZED, true);
    }

    const { matched, response } = await handler.handle(request, { prefix: V1_RPC_PATH });

    return matched ? response : new Response("not found", { status: 404 });
  } catch (error) {
    logUnhandled(request, error);

    return refusal(
      new ORPCError("INTERNAL_SERVER_ERROR"),
      COMMON_ERROR_STATUSES.INTERNAL_SERVER_ERROR,
      false,
    );
  }
};
