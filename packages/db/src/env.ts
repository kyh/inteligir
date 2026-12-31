const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site's own database where it is a local file, or undefined when unset or blank. */
export const databaseUrl = () => text(process.env.TURSO_DATABASE_URL);

/** The Turso organization a hosted site's databases are in, or undefined when unset or blank. */
export const tursoOrg = () => text(process.env.TURSO_ORG);

/** What lets a hosted site make, open and delete databases at Turso, or undefined when unset or blank. */
export const tursoApiToken = () => text(process.env.TURSO_API_TOKEN);

/** The disposable database the test suites run on, or undefined when unset or blank. */
export const testDatabaseUrl = () => text(process.env.TEST_TURSO_DATABASE_URL);
