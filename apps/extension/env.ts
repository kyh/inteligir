/** True when the build runs under `NODE_ENV=production`, which bundles React's production build. */
export const isProduction = () => process.env.NODE_ENV === "production";
