import { env } from "../env.ts";

type AppUrlEnv = Pick<
  typeof env,
  "BETTER_AUTH_URL" | "PORT" | "VERCEL_ENV" | "VERCEL_PROJECT_PRODUCTION_URL" | "VERCEL_URL"
>;

const vercelProductionUrlOf = ({
  VERCEL_PROJECT_PRODUCTION_URL,
}: Pick<AppUrlEnv, "VERCEL_PROJECT_PRODUCTION_URL">) =>
  VERCEL_PROJECT_PRODUCTION_URL === undefined ? null : `https://${VERCEL_PROJECT_PRODUCTION_URL}`;

/** The origin this server is reached at: `BETTER_AUTH_URL` when set, else the Vercel deployment's, else localhost. */
export const appUrlOf = (source: AppUrlEnv) => {
  if (source.BETTER_AUTH_URL !== undefined) {
    return source.BETTER_AUTH_URL;
  }

  const productionUrl = vercelProductionUrlOf(source);

  if (source.VERCEL_ENV === "production" && productionUrl !== null) {
    return productionUrl;
  }

  if (source.VERCEL_ENV === "preview" && source.VERCEL_URL !== undefined) {
    return `https://${source.VERCEL_URL}`;
  }

  return `http://localhost:${source.PORT ?? "3000"}`;
};

export const APP_URL = appUrlOf(env);

/** This one deployment's own address on Vercel, which its owner may open instead. */
export const DEPLOYMENT_URL = env.VERCEL_URL === undefined ? null : `https://${env.VERCEL_URL}`;
