const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The app a script drives: SMOKE_URL, else the local dev server on PORT. */
export const appUrl = () =>
  text(process.env.SMOKE_URL) ?? `http://localhost:${text(process.env.PORT) ?? "3000"}`;

/** The database this process was pointed at, or undefined when unset or blank. */
export const databaseUrl = () => text(process.env.TURSO_DATABASE_URL);

/** Where the server asks a stand-in for X, or undefined when it asks X itself. */
export const xStandIn = () => text(process.env.X_STAND_IN);

/** Where the server asks a stand-in for Raindrop, or undefined when it asks Raindrop itself. */
export const raindropStandIn = () => text(process.env.RAINDROP_STAND_IN);

/** Where the server asks a stand-in for the AI model, or undefined when it asks the model itself. */
export const modelStandIn = () => text(process.env.AI_GATEWAY_STAND_IN);

/** A Chromium for `pnpm e2e` other than the one playwright-core installed, such as a system one. */
export const chromiumPath = () => text(process.env.E2E_CHROMIUM);
