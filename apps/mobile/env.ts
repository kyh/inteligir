/** This process's variables for Expo's command, which then reports nothing. */
export const expoCliEnv = () => ({ ...process.env, EXPO_NO_TELEMETRY: "1" });
