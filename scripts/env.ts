const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The site `pnpm e2e` drives: 5174 on this machine, or the port PORT names. */
export const siteUrl = () => `http://localhost:${text(process.env.PORT) ?? "5174"}`;

/** What signs in there. */
export const ownerPassword = () => text(process.env.OWNER_PASSWORD);

/** A Chromium other than the one playwright-core installed, such as a system one. */
export const chromiumPath = () => text(process.env.E2E_CHROMIUM);
