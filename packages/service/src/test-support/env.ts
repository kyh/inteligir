/** Whether this run is CI's, where a skipped database suite would hide a failure. */
export const runsInCi = () => {
  const ci = process.env.CI?.trim();

  return ci !== undefined && ci !== "";
};

export const OWNER_PASSWORD = "a suite's own password";

/** Has the service, imported after this call, ask stand-ins for X and for the AI Gateway. */
export const setSuiteEnv = () => {
  process.env.AI_GATEWAY_STAND_IN = "http://127.0.0.1:39798";
  process.env.OWNER_PASSWORD = OWNER_PASSWORD;
  process.env.X_STAND_IN = "http://127.0.0.1:39799";
};
