import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();

    return trimmed === "" ? undefined : trimmed;
  });

const origin = optionalText.pipe(
  z
    .url({ protocol: /^https?$/u })
    .transform((url) => new URL(url).origin)
    .optional(),
);

const port = optionalText.pipe(
  z
    .string()
    .regex(/^\d{1,5}$/u, "PORT must be a port number")
    .optional(),
);

const emails = optionalText.transform((list) =>
  list === undefined
    ? undefined
    : new Set(list.split(",").map((email) => email.trim().toLowerCase())),
);

const PASSWORD_MIN = 12;

const configSchema = z.object({
  ACCOUNTS_EMAIL_FROM: optionalText,

  ACCOUNTS_ONLY_FOR: emails,

  AI_GATEWAY_API_KEY: optionalText,

  AI_GATEWAY_STAND_IN: origin,

  BETTER_AUTH_URL: origin,

  OWNER_PASSWORD: optionalText.pipe(
    z
      .string()
      .min(PASSWORD_MIN, `OWNER_PASSWORD needs ${PASSWORD_MIN} characters or more`)
      .optional(),
  ),

  PORT: port,

  RESEND_API_KEY: optionalText,

  RESEND_STAND_IN: origin,

  X_STAND_IN: origin,
});

const platformSchema = z.object({
  NODE_ENV: optionalText,
  PATH: optionalText,
  VERCEL: optionalText,
  VERCEL_ENV: optionalText,
  VERCEL_PROJECT_PRODUCTION_URL: optionalText,
  VERCEL_URL: optionalText,
});

const envSchema = z.object({ ...configSchema.shape, ...platformSchema.shape });

export const ENV_KEYS = configSchema.keyof().options;

export const PLATFORM_ENV_KEYS = platformSchema.keyof().options;

export const parseEnv = (source: NodeJS.ProcessEnv) => envSchema.parse(source);

export const env = parseEnv(process.env);
