import { db } from "@repo/db/drizzle-client";

import { pruneUnnamedRegistrations } from "../auth/connected-assistants.ts";
import { serveCronSteps } from "../cron.ts";
import type { CronStep } from "../cron.ts";
import { env } from "../env.ts";
import { emptyDeletedAccounts } from "../blobs/deleted-account-blobs.ts";
import { releaseUnnamedBlobs } from "../blobs/blob-release.ts";
import { removeOrphanVaults } from "../vault/vault.ts";
import { pruneChangeSets, pruneOpAnswers } from "../workspace/workspace-prunes.ts";

const STORE_SWEEP_MS = 240_000;

const stepsAt = (now: number) =>
  [
    {
      name: "changeSets",
      run: async () => await db.transaction(async (tx) => await pruneChangeSets(tx, now)),
    },
    {
      name: "files",
      run: async () => await db.transaction(async (tx) => await releaseUnnamedBlobs(tx, now)),
    },
    {
      name: "opAnswers",
      run: async () => await db.transaction(async (tx) => await pruneOpAnswers(tx, now)),
    },
    { name: "registrations", run: async () => await pruneUnnamedRegistrations(now) },
    { name: "vaults", run: removeOrphanVaults },
    { name: "deletedAccounts", run: async () => await emptyDeletedAccounts(now + STORE_SWEEP_MS) },
  ] satisfies CronStep[];

export const serveHousekeeping = async (request: Request) =>
  await serveCronSteps(request, env.CRON_SECRET, stepsAt(Date.now()));
