import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";

import { createClient } from "@libsql/client";
import { createClient as createTursoClient } from "@tursodatabase/api";

import { closeVaultDb, getVaultDb } from "./drizzle-client.ts";
import { vault } from "./drizzle-schema-vault.ts";
import { tursoApiToken, tursoOrg } from "./env.ts";
import { templatePlace, vaultPlace } from "./vault-url.ts";

const turso = () => {
  const [org, token] = [tursoOrg(), tursoApiToken()];

  if (org === undefined || token === undefined) {
    throw new Error("Set TURSO_ORG and TURSO_API_TOKEN: a site with accounts makes databases.");
  }

  return createTursoClient({ org, token }).databases;
};

const accepting = async (status: number, asking: Promise<unknown>) => {
  try {
    await asking;
  } catch (error) {
    // WARNING: the package declares its error's class and doesn't export it.
    if (!(error instanceof Error && "status" in error && error.status === status)) {
      throw error;
    }
  }
};

const ALREADY_THERE = 409;

const NOT_THERE = 404;

/** Makes the hosted database that new people's are copied from. A local one makes itself. */
export const makeTemplate = async () => {
  const template = templatePlace();

  if (template.kind === "hosted") {
    const { group } = await turso().get(template.site);
    await accepting(ALREADY_THERE, turso().create(template.name, { group }));
  }
};

/** Makes a person's database, a copy of the template, unless they have one. */
export const makeVaultDatabase = async (userId: string) => {
  const [place, template] = [vaultPlace(userId), templatePlace()];

  if (place.kind === "hosted" && template.kind === "hosted") {
    const { group } = await turso().get(template.name);
    const seed = { name: template.name, type: "database" } as const;
    await accepting(ALREADY_THERE, turso().create(place.name, { group, seed }));
  } else if (place.kind === "file" && !existsSync(place.path)) {
    if (template.kind !== "file" || !existsSync(template.path)) {
      throw new Error("There is no database to copy for a new person: run pnpm db:migrate.");
    }

    const client = createClient({ url: template.url });

    try {
      await client.execute({ args: [place.path], sql: "vacuum into ?" });
    } finally {
      client.close();
    }
  }
};

const answers = async (userId: string) => {
  try {
    await getVaultDb(userId).$count(vault);

    return true;
  } catch {
    return false;
  }
};

/** Sees that a person has a database before they are let in. */
export const ensureVaultDatabase = async (userId: string) => {
  if (vaultPlace(userId).kind === "file" || !(await answers(userId))) {
    await makeVaultDatabase(userId);
  }
};

/** Deletes a person's database with everything in it. */
export const deleteVaultDatabase = async (userId: string) => {
  const place = vaultPlace(userId);
  closeVaultDb(userId);

  if (place.kind === "hosted") {
    await accepting(NOT_THERE, turso().delete(place.name));

    return;
  }

  for (const end of ["", "-journal", "-shm", "-wal"]) {
    // oxlint-disable-next-line no-await-in-loop -- the database goes before what SQLite keeps beside it
    await rm(`${place.path}${end}`, { force: true });
  }
};
