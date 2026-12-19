import { v1Contract } from "@repo/contract/rpc/v1-contract";
import { implement } from "@orpc/server";
import type { ResponseHeadersHandlerPluginContext } from "@orpc/server/plugins";

import type { JobKick } from "../workspace/workspace-store.ts";
import type { AppPrincipal } from "../workspace/workspace-principal.ts";

export interface RpcContext extends ResponseHeadersHandlerPluginContext {
  readonly principal: AppPrincipal;
  readonly headers: Headers;
  readonly kickJobs: JobKick;
}

export const os = implement(v1Contract).$context<RpcContext>();
