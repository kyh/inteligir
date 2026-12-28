const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site's database, under either name a host's Postgres gives it. */
export const postgresUrl = () => text(process.env.POSTGRES_URL) ?? text(process.env.DATABASE_URL);

/** The same database past its pooler, which a migration needs, or as it is without one. */
export const directPostgresUrl = () =>
  text(process.env.POSTGRES_URL_NON_POOLING) ??
  text(process.env.DATABASE_URL_UNPOOLED) ??
  postgresUrl();

/** The server the suites make their run's databases on. */
export const testPostgresUrl = () => text(process.env.TEST_POSTGRES_URL);

/** Whether this run is CI's, where a skipped database suite would hide a failure. */
export const runsInCi = () => text(process.env.CI) !== undefined;

/** The run's databases as `giveRunDatabases` wrote them, or undefined outside a run. */
export const runDatabasesJson = () => text(process.env.TEST_DATABASES);

/** Hands the run's databases to every suite file's process, which inherits this one's env. */
export const giveRunDatabases = (json: string) => {
  process.env.TEST_DATABASES = json;
};

/** Has the client, imported after this call, open `url`. */
export const pointClientAt = (url: string) => {
  process.env.POSTGRES_URL = url;
};
