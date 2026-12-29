/** Whether this run is CI's, where a skipped database suite would hide a failure. */
export const runsInCi = () => {
  const ci = process.env.CI?.trim();

  return ci !== undefined && ci !== "";
};

export const OWNER_PASSWORD = "a suite's own password";

/** Has the service, imported after this call, give everyone an account by a code from `resendUrl`. */
export const setAccountsEnv = (resendUrl: string) => {
  delete process.env.OWNER_PASSWORD;
  process.env.ACCOUNTS_EMAIL_FROM = "Inteligir <hello@inteligir.example>";
  process.env.RESEND_API_KEY = "a key";
  process.env.RESEND_STAND_IN = resendUrl;
};

/** Has the service, imported after this call, ask a stand-in for X. */
export const setSuiteEnv = () => {
  process.env.OWNER_PASSWORD = OWNER_PASSWORD;
  process.env.X_STAND_IN = "http://127.0.0.1:39799";
};
