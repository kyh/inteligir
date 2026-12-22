const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The app's database, or undefined when unset or blank. */
export const postgresUrl = () => text(process.env.POSTGRES_URL);

/** The direct, non-pooling URL drizzle-kit prefers, or the app's database without one. */
export const directPostgresUrl = () => text(process.env.POSTGRES_URL_NON_POOLING) ?? postgresUrl();

/** Where the suites' databases are made, or undefined when unset or blank. */
export const testPostgresUrl = () => text(process.env.TEST_POSTGRES_URL);

export const inCi = () => text(process.env.CI) !== undefined;

/** This process's variables, with the app's and drizzle-kit's connection both at `url`. */
export const envPushingTo = (url: string) => ({
  ...process.env,
  POSTGRES_URL: url,
  POSTGRES_URL_NON_POOLING: url,
});

/** Points the app's connection, opened after this call, at `url`. */
export const pointAppAt = (url: string) => {
  process.env.POSTGRES_URL = url;
};

/** The run's databases as `handOverDatabases` wrote them, which each suite file's process inherits. */
export const handedOverDatabases = () => process.env.TEST_DATABASES;

export const handOverDatabases = (databases: string) => {
  process.env.TEST_DATABASES = databases;
};
