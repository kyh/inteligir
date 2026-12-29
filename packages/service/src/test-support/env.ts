/** Whether this run is CI's, where a skipped database suite would hide a failure. */
export const runsInCi = () => {
  const ci = process.env.CI?.trim();

  return ci !== undefined && ci !== "";
};

export const OWNER_PASSWORD = "a suite's own password";

/** Has the service, imported after this call, ask a stand-in for X. */
export const setSuiteEnv = () => {
  process.env.OWNER_PASSWORD = OWNER_PASSWORD;
  process.env.X_STAND_IN = "http://127.0.0.1:39799";
};
