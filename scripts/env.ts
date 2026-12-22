const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The app a script drives: SMOKE_URL, else the local dev server on its pinned port. */
export const appUrl = () => text(process.env.SMOKE_URL) ?? "http://localhost:5174";

/** Whether SMOKE_URL names the app, rather than the local dev server. */
export const namesApp = () => text(process.env.SMOKE_URL) !== undefined;

/** What lets a request past a deployment's protection, when it has any. */
export const vercelBypassSecret = () => text(process.env.VERCEL_AUTOMATION_BYPASS_SECRET);

export const inCi = () => text(process.env.CI) !== undefined;

/** The database a shell names, before any env file does. */
export const shellPostgresUrl = () => text(process.env.POSTGRES_URL);

/** A Chromium for `pnpm prove` other than the one playwright-core installed, such as a system one. */
export const chromiumPath = () => text(process.env.PROVE_CHROMIUM);
