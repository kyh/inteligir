import { readSession } from "@repo/service/auth/auth";
import { headers } from "next/headers";
import { cache } from "react";

export const getSession = cache(async () => await readSession(await headers()));
