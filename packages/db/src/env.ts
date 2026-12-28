const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The app's database, or undefined when unset or blank. Neon names it `DATABASE_URL`. */
export const postgresUrl = () => text(process.env.POSTGRES_URL) ?? text(process.env.DATABASE_URL);

/** The direct, non-pooling URL a migration needs, or the app's database without one. */
export const directPostgresUrl = () =>
  text(process.env.POSTGRES_URL_NON_POOLING) ??
  text(process.env.DATABASE_URL_UNPOOLED) ??
  postgresUrl();

/** The disposable database the test suites run on, or undefined when unset or blank. */
export const testPostgresUrl = () => text(process.env.TEST_POSTGRES_URL);
