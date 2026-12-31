export const OWNER_PASSWORD = "a suite's own password";

/** Has the service, imported after this call, give everyone an account by a code from `resendUrl`. */
export const setAccountsEnv = (resendUrl: string) => {
  delete process.env.OWNER_PASSWORD;
  process.env.ACCOUNTS_EMAIL_FROM = "Inteligir <hello@inteligir.example>";
  process.env.ACCOUNTS_ONLY_FOR = "ada@example.com, bo@example.com, cy@example.com, di@example.com";
  process.env.RESEND_API_KEY = "a key";
  process.env.RESEND_STAND_IN = resendUrl;
};

/** Has the service, imported after this call, ask stand-ins for X and for the AI Gateway. */
export const setSuiteEnv = () => {
  process.env.AI_GATEWAY_STAND_IN = "http://127.0.0.1:39797";
  process.env.OWNER_PASSWORD = OWNER_PASSWORD;
  process.env.X_STAND_IN = "http://127.0.0.1:39799";
};
