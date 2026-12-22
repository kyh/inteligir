/** The site this build talks to, as set. Written whole: Expo inlines only the literal read. */
export const cloudUrlSetting = () => process.env.EXPO_PUBLIC_CLOUD_URL;

/** A copy of this process's variables, for a suite's child process. */
export const inheritedEnv = () => ({ ...process.env });
