const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The variables the command reads; blank counts as unset. */
export type CommandEnv = Readonly<{
  INTELIGIR_SITE?: string | undefined;
  XDG_CONFIG_HOME?: string | undefined;
}>;

/** This process's variables, as the command reads them. */
export const commandEnv = () =>
  ({
    INTELIGIR_SITE: text(process.env.INTELIGIR_SITE),
    XDG_CONFIG_HOME: text(process.env.XDG_CONFIG_HOME),
  }) satisfies CommandEnv;
