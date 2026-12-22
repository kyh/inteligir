import { env, localPort, vercelEnv, vercelHost, vercelProductionHost } from "./env.ts";

const httpsUrl = (host: string | undefined) => (host === undefined ? null : `https://${host}`);

const VERCEL_PRODUCTION_URL = httpsUrl(vercelProductionHost());

export const DEPLOYMENT_ORIGIN = httpsUrl(vercelHost());

const deploymentUrl = () => {
  if (vercelEnv() === "production" && VERCEL_PRODUCTION_URL !== null) {
    return VERCEL_PRODUCTION_URL;
  }

  if (vercelEnv() === "preview" && DEPLOYMENT_ORIGIN !== null) {
    return DEPLOYMENT_ORIGIN;
  }

  return `http://localhost:${localPort()}`;
};

export const APP_URL = env.APP_URL ?? deploymentUrl();
