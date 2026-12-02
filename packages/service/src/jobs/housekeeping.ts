import { db } from "@repo/db/drizzle-client";

import { pruneUnnamedRegistrations } from "../auth/connected-assistants.ts";
import { serveCron } from "../cron.ts";
import { env } from "../env.ts";
import { askMissingChecks } from "../feeds/feed-store.ts";
import { emptyDeletedAccounts } from "../files/deleted-account-files.ts";
import { releaseUnnamedFiles } from "../files/file-release.ts";
import { pruneChangeSets, pruneOpAnswers } from "../library/library-prunes.ts";

const STORE_SWEEP_MS = 240_000;

const runHousekeeping = async () => {
  const now = Date.now();
  const changeSets = await db.transaction(async (tx) => await pruneChangeSets(tx, now));
  const files = await db.transaction(async (tx) => await releaseUnnamedFiles(tx, now));
  const opAnswers = await db.transaction(async (tx) => await pruneOpAnswers(tx, now));
  const registrations = await pruneUnnamedRegistrations(now);
  const deletedAccounts = await emptyDeletedAccounts(now + STORE_SWEEP_MS);
  const feeds = await askMissingChecks(db, now);

  return { changeSets, deletedAccounts, feeds, files, opAnswers, registrations };
};

export const serveHousekeeping = async (request: Request) =>
  await serveCron(request, env.CRON_SECRET, runHousekeeping);
