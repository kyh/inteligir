import { deployment, env } from "./env.ts";

const VERCEL_PRODUCTION_URL =
  deployment.productionHost === undefined ? null : `https://${deployment.productionHost}`;

const deploymentUrl = () => {
  if (deployment.kind === "production" && VERCEL_PRODUCTION_URL !== null) {
    return VERCEL_PRODUCTION_URL;
  }

  if (deployment.kind === "preview" && deployment.host !== undefined) {
    return `https://${deployment.host}`;
  }

  return `http://localhost:${deployment.port}`;
};

export const APP_URL = env.APP_URL ?? deploymentUrl();

export const DEPLOYMENT_ORIGIN =
  deployment.host === undefined ? null : `https://${deployment.host}`;
