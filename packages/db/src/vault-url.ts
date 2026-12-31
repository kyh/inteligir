import { createHash } from "node:crypto";

import { databaseUrl, tursoOrg } from "./env.ts";

const PERSON_LENGTH = 20;

const DNS_LABEL_MAX = 63;

const TEMPLATE = "template";

// WARNING: a database's name can't hold a capital, so ids that differ only in case need more than lower case.
const personOf = (userId: string) =>
  BigInt(`0x${createHash("sha256").update(userId).digest("hex")}`)
    .toString(36)
    .slice(-PERSON_LENGTH);

const hostedAt = (url: string) => {
  const org = tursoOrg();

  if (org === undefined) {
    throw new Error("Set TURSO_ORG to the slug of the Turso organization the database is in.");
  }

  const { host } = new URL(url);
  const end = host.indexOf(`-${org}.`);

  if (end === -1) {
    throw new Error(`TURSO_DATABASE_URL is not a database in TURSO_ORG, "${org}".`);
  }

  const name = host.slice(0, end);

  if (`${name}-${org}`.length + 1 + PERSON_LENGTH > DNS_LABEL_MAX) {
    throw new Error(`The database's name, "${name}", is too long to name each person's after it.`);
  }

  return { name, rest: host.slice(end) };
};

const placeOf = (suffix: string) => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  if (url.startsWith("file:")) {
    const path = `${url.slice("file:".length)}-${suffix}`;

    return { kind: "file", path, url: `file:${path}` } as const;
  }

  const { name, rest } = hostedAt(url);
  const { protocol } = new URL(url);

  return {
    kind: "hosted",
    name: `${name}-${suffix}`,
    site: name,
    url: `${protocol}//${name}-${suffix}${rest}`,
  } as const;
};

/** Where the template is: beside the site's own database, and named after it. */
export const templatePlace = () => placeOf(TEMPLATE);

/** Where one person's vault is on a site with accounts. */
export const vaultPlace = (userId: string) => placeOf(personOf(userId));
