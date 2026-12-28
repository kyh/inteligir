import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { readSession } from "@repo/service/auth/auth";

/** RSC-only: cache the session lookup within a request. */
export const getSession = cache(async () => await readSession(await headers()));
