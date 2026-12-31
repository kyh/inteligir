import { databaseUrl, tursoOrg } from "./env.ts";

const PREFIX = "inteligir";

const DNS_LABEL_MAX = 63;

/** The longest a person's slug may be, so that a host has room for it. */
export const SLUG_MAX = 16;

const TEMPLATE = "template";

// WARNING: a local vault is named after the site's file, as SQLite names what it keeps beside one.
const RESERVED: ReadonlySet<string> = new Set([TEMPLATE, "journal", "shm", "wal"]);

/** Whether a database can be named after this, as those of people with an account are. */
export const isSlug = (id: string) =>
  id.length <= SLUG_MAX && /^[\da-z]+(?:-[\da-z]+)*$/u.test(id) && !RESERVED.has(id);

const hostEndOf = (url: string) => {
  const org = tursoOrg();

  if (org === undefined) {
    throw new Error("Set TURSO_ORG to the slug of the Turso organization the database is in.");
  }

  if (`${PREFIX}--${org}`.length + SLUG_MAX > DNS_LABEL_MAX) {
    throw new Error(`TURSO_ORG, "${org}", is too long to name databases in.`);
  }

  const { host } = new URL(url);
  const end = host.indexOf(`-${org}.`);

  if (end === -1) {
    throw new Error(`TURSO_DATABASE_URL is not a database in TURSO_ORG, "${org}".`);
  }

  return { rest: host.slice(end), site: host.slice(0, end) };
};

const placeOf = (slug: string) => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  if (url.startsWith("file:")) {
    const path = `${url.slice("file:".length)}-${slug}`;

    return { kind: "file", path, url: `file:${path}` } as const;
  }

  const { rest, site } = hostEndOf(url);
  const name = `${PREFIX}-${slug}`;

  return { kind: "hosted", name, site, url: `${new URL(url).protocol}//${name}${rest}` } as const;
};

/** Where the database that new people's are copied from is. */
export const templatePlace = () => placeOf(TEMPLATE);

/** Where one person's vault is on a site with accounts: in a database named after their slug, their id. */
export const vaultPlace = (userId: string) => {
  if (!isSlug(userId)) {
    throw new Error("No database is named after this person.");
  }

  return placeOf(userId);
};
