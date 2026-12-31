const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site's database, or undefined when unset or blank. */
export const databaseUrl = () => text(process.env.TURSO_DATABASE_URL);

/** The hosted database's token, or undefined when unset or blank, as for a local file. */
export const databaseAuthToken = () => text(process.env.TURSO_AUTH_TOKEN);

/** The disposable database the test suites run on, or undefined when unset or blank. */
export const testDatabaseUrl = () => text(process.env.TEST_TURSO_DATABASE_URL);
