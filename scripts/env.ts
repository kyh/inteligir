const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The Postgres the shell names, or undefined when unset or blank. */
export const postgresUrl = () => text(process.env.POSTGRES_URL);

/** This process's variables for bootstrap's commands: a blank URL would hide the env files' one. */
export const bootstrapEnv = () => {
  const { POSTGRES_URL: _, ...rest } = process.env;
  const url = postgresUrl();

  return url === undefined ? rest : { ...rest, POSTGRES_URL: url };
};

/** The deployment `pnpm smoke` checks, or undefined for the local app. */
export const smokeUrl = () => text(process.env.SMOKE_URL);

/** The app this machine serves: 5174, or the port PORT names. */
export const localAppUrl = () => `http://localhost:${text(process.env.PORT) ?? "5174"}`;

/** The secret that carries the smoke past a deployment's protection. */
export const vercelBypassSecret = () => text(process.env.VERCEL_AUTOMATION_BYPASS_SECRET);

/** Whether this run is CI's, where a leg that cannot run fails rather than skips. */
export const runsInCi = () => text(process.env.CI) !== undefined;

/** A Chromium for `pnpm prove` other than the one playwright-core installed, such as a system one. */
export const chromiumPath = () => text(process.env.PROVE_CHROMIUM);
