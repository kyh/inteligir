import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";

import { createClient } from "@libsql/client";

import { templatePlace, vaultPlace } from "./database-places.ts";
import type { DatabasePlace } from "./database-places.ts";
import { closeVaultDb } from "./drizzle-client.ts";
import { databaseToken, TURSO_GROUP, tursoDatabases } from "./turso.ts";

const ALREADY_THERE = 409;

const NOT_THERE = 404;

const isDone = async (asking: Promise<unknown>, status: number) => {
  try {
    await asking;

    return true;
  } catch (error) {
    // WARNING: the package declares its error's class and doesn't export it.
    if (error instanceof Error && "status" in error && error.status === status) {
      return false;
    }

    throw error;
  }
};

/**
 * Makes the site's own database, or the one that new people's are copied from, unless it is there. A
 * local one makes itself.
 */
export const makeSharedDatabase = async (place: DatabasePlace) => {
  if (place.kind === "file") {
    return;
  }

  // WARNING: first, since a refusal here says which setting to check.
  await databaseToken();
  await isDone(tursoDatabases().create(place.name, { group: TURSO_GROUP.name }), ALREADY_THERE);

  const { hostname } = await tursoDatabases().get(place.name);

  if (hostname !== place.host) {
    throw new Error(
      `The database "${place.name}" is at ${hostname}, not ${place.host}: the group "${TURSO_GROUP.name}" has to be in ${TURSO_GROUP.location}.`,
    );
  }
};

/**
 * Makes a person's database, a copy of the template. False when one of that name is there already,
 * whoever's it is.
 */
export const makeVaultDatabase = async (userId: string) => {
  const [place, template] = [vaultPlace(userId), templatePlace()];

  if (place.kind === "hosted" && template.kind === "hosted") {
    const seed = { name: template.name, type: "database" } as const;
    const options = { group: TURSO_GROUP.name, seed };

    return await isDone(tursoDatabases().create(place.name, options), ALREADY_THERE);
  }

  if (place.kind !== "file" || template.kind !== "file" || !existsSync(template.path)) {
    throw new Error("There is no database to copy for a new person: run pnpm db:push.");
  }

  if (existsSync(place.path)) {
    return false;
  }

  const client = createClient({ url: template.url });

  try {
    await client.execute({ args: [place.path], sql: "vacuum into ?" });
  } finally {
    client.close();
  }

  return true;
};

/** Deletes a person's database with everything in it. */
export const deleteVaultDatabase = async (userId: string) => {
  const place = vaultPlace(userId);
  closeVaultDb(userId);

  if (place.kind === "hosted") {
    await isDone(tursoDatabases().delete(place.name), NOT_THERE);

    return;
  }

  for (const end of ["", "-journal", "-shm", "-wal"]) {
    // oxlint-disable-next-line no-await-in-loop -- the database goes before what SQLite keeps beside it
    await rm(`${place.path}${end}`, { force: true });
  }
};
