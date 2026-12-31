import { databaseUrl } from "./env.ts";
import { TURSO_GROUP, tursoAccess } from "./turso.ts";

const PREFIX = "inteligir";

const DNS_LABEL_MAX = 63;

const SLUG_MAX = 16;

const TEMPLATE = "template";

// WARNING: a local vault is named after the site's file, as SQLite names what it keeps beside one.
const RESERVED: ReadonlySet<string> = new Set([TEMPLATE, "journal", "shm", "wal"]);

const isSlug = (id: string) =>
  id.length <= SLUG_MAX && /^[\da-z]+(?:-[\da-z]+)*$/u.test(id) && !RESERVED.has(id);

const placeOf = (slug?: string) => {
  const end = slug === undefined ? "" : `-${slug}`;
  const local = databaseUrl();

  if (local?.startsWith("file:") === true) {
    const path = `${local.slice("file:".length)}${end}`;

    return { kind: "file", path, url: `file:${path}` } as const;
  }

  const { org } = tursoAccess();

  if (`${PREFIX}--${org}`.length + SLUG_MAX > DNS_LABEL_MAX) {
    throw new Error(`TURSO_ORG, "${org}", is too long to name databases in.`);
  }

  const name = `${PREFIX}${end}`;
  const host = `${name}-${org}.${TURSO_GROUP.location}.turso.io`;

  return { host, kind: "hosted", name, url: `libsql://${host}` } as const;
};

/** Where a database is: a file on this machine when TURSO_DATABASE_URL names one, or at Turso. */
export type DatabasePlace = ReturnType<typeof placeOf>;

/** Where the site's own database is. */
export const sitePlace = () => placeOf();

/** Where the database that new people's are copied from is. */
export const templatePlace = () => placeOf(TEMPLATE);

/** Where one person's vault is: in a database named after their username, which is their id. */
export const vaultPlace = (userId: string) => {
  if (!isSlug(userId)) {
    throw new Error("No database is named after this person.");
  }

  return placeOf(userId);
};
