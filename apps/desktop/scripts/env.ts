const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

const isReleaseSecret = (name: string) =>
  name.startsWith("CSC_") ||
  name.startsWith("APPLE_") ||
  name === "GH_TOKEN" ||
  name === "GITHUB_TOKEN";

/** The shell's variables, release secrets included: for git, gh and the preflight's checks. */
export const shellEnv = () => ({ ...process.env });

/** The shell's variables without its release secrets: for every other child. */
export const cleanEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([name]) => !isReleaseSecret(name)));

/** The Developer ID identity the shell names, or undefined when unset or blank. */
export const signingIdentity = () => text(process.env.APPLE_SIGNING_IDENTITY);

/** Leaves electron-builder, which reads this process's env, only the secrets given here. */
export const giveBuilderSecrets = (secrets: NodeJS.ProcessEnv) => {
  for (const name of Object.keys(process.env)) {
    if (isReleaseSecret(name)) {
      Reflect.deleteProperty(process.env, name);
    }
  }

  Object.assign(process.env, secrets);
};
