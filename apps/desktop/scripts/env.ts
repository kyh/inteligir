/** A copy of this process's variables. */
export const inheritedEnv = () => ({ ...process.env });

/** Drops every variable `isDropped` names, then sets `values`: electron-builder reads both from here. */
export const replaceEnv = (
  isDropped: (name: string) => boolean,
  values: Readonly<Record<string, string | undefined>>,
) => {
  for (const name of Object.keys(process.env)) {
    if (isDropped(name)) {
      Reflect.deleteProperty(process.env, name);
    }
  }

  Object.assign(process.env, values);
};
