/** Sets a variable for this suite's process, before the module that reads it loads. */
export const setSuiteEnv = (name: string, value: string) => {
  process.env[name] = value;
};
