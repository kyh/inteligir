import path from "node:path";

import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();

    return trimmed === "" ? undefined : trimmed;
  });

const envSchema = z
  .object({
    /** Where people reach this server. Passkeys are bound to it, so a new address needs new ones. */
    APP_URL: optionalText.pipe(
      z
        .url({ protocol: /^https?$/u })
        .transform((url) => new URL(url).origin)
        .optional(),
    ),

    /** A private GitHub repository the history is pushed to, as https://github.com/you/repo.git. */
    BACKUP_REPO: optionalText.pipe(z.url({ protocol: /^https$/u }).optional()),

    /** A token that can write that one repository's contents. */
    BACKUP_TOKEN: optionalText,

    DATA_DIR: optionalText.transform((dir) => path.resolve(dir ?? ".data")),

    PATH: z.string(),

    PORT: optionalText.transform((port) => Number(port ?? 8080)).pipe(z.int().min(1).max(65_535)),

    /** Railway names the server's public host here. */
    RAILWAY_PUBLIC_DOMAIN: optionalText,

    /** Registers the first passkey, once. A new code registers one more, for a lost one. */
    SETUP_CODE: optionalText.pipe(z.string().min(16).optional()),
  })
  .transform((env) => ({
    ...env,
    APP_URL:
      env.APP_URL ??
      (env.RAILWAY_PUBLIC_DOMAIN === undefined
        ? `http://localhost:${String(env.PORT)}`
        : `https://${env.RAILWAY_PUBLIC_DOMAIN}`),
  }));

export const env = envSchema.parse(process.env);
