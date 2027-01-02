/** Has the service, imported after this call, ask stand-ins for X, Raindrop and the AI Gateway, email nobody
 * and open only to the people the suites sign up. */
export const setSuiteEnv = () => {
  process.env.ACCOUNTS_EMAIL_FROM = "";
  process.env.ACCOUNTS_ONLY_FOR =
    "ada@example.com, bob@example.com, cyd@example.com, dee@example.com";
  process.env.AI_GATEWAY_STAND_IN = "http://127.0.0.1:39797";
  process.env.RAINDROP_STAND_IN = "http://127.0.0.1:39798";
  process.env.X_STAND_IN = "http://127.0.0.1:39799";
};
