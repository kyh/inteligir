import type { NextRequest } from "next/server";
import { appRouter, createORPCContext } from "@repo/service";
import { RPCHandler } from "@orpc/server/fetch";

import { logUnexpectedErrors } from "#/orpc/log-unexpected-errors.ts";
import { isCrossOrigin, jsonError } from "#/orpc/request.ts";

const handler = new RPCHandler(appRouter, {
  clientInterceptors: [logUnexpectedErrors],
});

export const POST = async (req: NextRequest) => {
  if (isCrossOrigin(req)) {
    return jsonError(403, "FORBIDDEN", "Cross-origin request blocked.");
  }

  const { response } = await handler.handle(req, {
    context: await createORPCContext({ headers: req.headers }),
    prefix: "/api/orpc",
  });

  return response ?? jsonError(404, "NOT_FOUND", "No procedure matches this path.");
};
