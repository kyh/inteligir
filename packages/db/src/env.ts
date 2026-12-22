const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The app's database, or undefined when unset or blank. */
export const postgresUrl = () => text(process.env.POSTGRES_URL);

/** The direct URL drizzle-kit takes past a pooler, or the app's database without one. */
export const directPostgresUrl = () => text(process.env.POSTGRES_URL_NON_POOLING) ?? postgresUrl();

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

/** This process's variables for a schema push into `url` and nowhere else. */
export const pushEnv = (url: string) => ({
  ...process.env,
  POSTGRES_URL: url,
  POSTGRES_URL_NON_POOLING: url,
});
