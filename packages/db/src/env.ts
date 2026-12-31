const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site's database, or undefined when unset or blank. */
export const databaseUrl = () => text(process.env.TURSO_DATABASE_URL);

/** The hosted databases' token, or undefined when unset or blank, as for a local file. */
export const databaseAuthToken = () => text(process.env.TURSO_AUTH_TOKEN);

/** The Turso organization the hosted databases are in, or undefined when unset or blank. */
export const tursoOrg = () => text(process.env.TURSO_ORG);

/** What lets a site with accounts make and delete databases at Turso, or undefined when unset or blank. */
export const tursoApiToken = () => text(process.env.TURSO_API_TOKEN);

/** The disposable database the test suites run on, or undefined when unset or blank. */
export const testDatabaseUrl = () => text(process.env.TEST_TURSO_DATABASE_URL);

/**
 * Whether everyone gets an account here, with a vault in a database of its own. Otherwise the site has
 * one owner, whose password always decides, and one database.
 */
export const hasAccounts = () =>
  text(process.env.OWNER_PASSWORD) === undefined &&
  text(process.env.ACCOUNTS_EMAIL_FROM) !== undefined &&
  text(process.env.RESEND_API_KEY) !== undefined;
