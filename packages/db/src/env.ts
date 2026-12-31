const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site's database, or undefined when unset or blank. */
export const databaseUrl = () => text(process.env.TURSO_DATABASE_URL);

/** The site's database, which throws when unset or blank. */
export const siteUrl = () => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  return url;
};

/** The hosted databases' token, or undefined when unset or blank, as for a local file. */
export const databaseAuthToken = () => text(process.env.TURSO_AUTH_TOKEN);

/** The Turso organization the hosted databases are in, or undefined when unset or blank. */
export const tursoOrg = () => text(process.env.TURSO_ORG);

/** What lets the site make and delete people's databases at Turso, or undefined when unset or blank. */
export const tursoApiToken = () => text(process.env.TURSO_API_TOKEN);

/** The disposable database the test suites run on, or undefined when unset or blank. */
export const testDatabaseUrl = () => text(process.env.TEST_TURSO_DATABASE_URL);
