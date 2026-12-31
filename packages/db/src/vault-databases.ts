import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";

import { createClient } from "@libsql/client";
import { createClient as createTursoClient } from "@tursodatabase/api";

import { closeVaultDb } from "./drizzle-client.ts";
import { tursoApiToken, tursoOrg } from "./env.ts";
import { templatePlace, vaultPlace } from "./vault-url.ts";

const turso = () => {
  const [org, token] = [tursoOrg(), tursoApiToken()];

  if (org === undefined || token === undefined) {
    throw new Error(
      "Set TURSO_ORG and TURSO_API_TOKEN: the site makes a database for each person.",
    );
  }

  return createTursoClient({ org, token }).databases;
};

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

/** Makes the hosted database that new people's are copied from. A local one makes itself. */
export const makeTemplate = async () => {
  const template = templatePlace();

  if (template.kind === "hosted") {
    const { group } = await turso().get(template.site);
    await isDone(turso().create(template.name, { group }), ALREADY_THERE);
  }
};

/**
 * Makes a person's database, a copy of the template. False when one of that name is there already,
 * whoever's it is.
 */
export const makeVaultDatabase = async (userId: string) => {
  const [place, template] = [vaultPlace(userId), templatePlace()];

  if (place.kind === "hosted" && template.kind === "hosted") {
    const { group } = await turso().get(template.name);
    const seed = { name: template.name, type: "database" } as const;

    return await isDone(turso().create(place.name, { group, seed }), ALREADY_THERE);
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
    await isDone(turso().delete(place.name), NOT_THERE);

    return;
  }

  for (const end of ["", "-journal", "-shm", "-wal"]) {
    // oxlint-disable-next-line no-await-in-loop -- the database goes before what SQLite keeps beside it
    await rm(`${place.path}${end}`, { force: true });
  }
};
