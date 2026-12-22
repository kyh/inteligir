/** Whether this web view runs a shipped build. Written whole: Expo inlines only the literal read. */
export const isProduction = process.env.NODE_ENV === "production";
