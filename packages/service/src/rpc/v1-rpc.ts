import { V1_RPC_PATH } from "@repo/contract/rpc/v1-contract";
import { V1_ERROR_STATUS_MAP } from "@repo/contract/rpc/v1-errors";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import type { RPCHandlerOptions } from "@orpc/server/fetch";
import {
  RequestLimitHandlerPlugin,
  ResponseHeadersHandlerPlugin,
  SignalSyncHandlerPlugin,
  TimeoutHandlerPlugin,
} from "@orpc/server/plugins";

import { FUNCTION_MAX_BODY_BYTES } from "../function-limits.ts";
import { kickJobs } from "../jobs/drain-jobs.ts";
import { logUnhandled } from "../log.ts";
import { accountRouter } from "./account-router.ts";
import { admit } from "./admit.ts";
import { vaultRouter } from "./vault-router.ts";
import { workspaceRouter } from "./workspace-router.ts";
import { os } from "./orpc.ts";
import type { RpcContext } from "./orpc.ts";
import { logRpcFailure } from "./rpc-log.ts";
import { retryAfterOf, rpcFault, rpcRefusal } from "./rpc-refusal.ts";

const v1Router = os.router({
  account: accountRouter,
  vault: vaultRouter,
  workspace: workspaceRouter,
});

type HandlerPlugins = NonNullable<RPCHandlerOptions<RpcContext>["plugins"]>;

const handlerOf = (plugins: HandlerPlugins) =>
  new RPCHandler(v1Router, {
    clientInterceptors: [
      onError((cause, { context }) => {
        const retryAfter = retryAfterOf(cause);

        if (retryAfter !== null) {
          context.resHeaders?.set("retry-after", String(retryAfter));
        }
      }),
    ],
    errorStatuses: V1_ERROR_STATUS_MAP,
    interceptors: [
      onError((cause, { path }) => {
        logRpcFailure("v1-rpc-failed", path, cause);
      }),
    ],
    plugins: [
      new RequestLimitHandlerPlugin({ maxBodySize: FUNCTION_MAX_BODY_BYTES }),
      new ResponseHeadersHandlerPlugin(),
      ...plugins,
    ],
  });

const STREAM_MS = 280_000;

const serving = (handler: ReturnType<typeof handlerOf>) => async (request: Request) => {
  try {
    const admission = await admit(request, "rpcCall");

    if (admission.kind === "refused") {
      return rpcRefusal(admission.refusal);
    }

    const { matched, response } = await handler.handle(request, {
      context: { headers: request.headers, kickJobs, principal: admission.principal },
      prefix: V1_RPC_PATH,
    });

    return matched ? response : new Response("not found", { status: 404 });
  } catch (error) {
    logUnhandled(request, error);

    return rpcFault();
  }
};

export const handleV1Rpc = serving(handlerOf([]));

export const handleV1Stream = serving(
  handlerOf([
    new TimeoutHandlerPlugin({ streamingTimeout: STREAM_MS, timeout: null }),
    new SignalSyncHandlerPlugin(),
  ]),
);
