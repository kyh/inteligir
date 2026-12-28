import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();

    return trimmed === "" ? undefined : trimmed;
  });

/** Short enough to type, long enough that nobody guesses it at ten tries a minute. */
const PASSWORD_MIN = 12;

const envSchema = z.object({
  /** The site's own address, where Vercel's variables don't say it. */
  APP_URL: optionalText.pipe(
    z
      .url({ protocol: /^https?$/u })
      .transform((url) => new URL(url).origin)
      .optional(),
  ),

  /** What signs the owner in. */
  OWNER_PASSWORD: optionalText.pipe(
    z
      .string()
      .min(PASSWORD_MIN, `OWNER_PASSWORD needs ${String(PASSWORD_MIN)} characters or more.`)
      .optional(),
  ),

  /** Off Vercel, a command that stands in for Obsidian's client. */
  VAULT_CLIENT_COMMAND: optionalText,

  /** Off Vercel, the folder the vault is kept in. */
  VAULT_DIR: optionalText.transform((dir) => dir ?? ".data/vault"),
});

export const parseEnv = (source: NodeJS.ProcessEnv) => envSchema.parse(source);

export const env = parseEnv(process.env);

const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** Whether this runs on Vercel, whose proxy alone sets the client IP headers we trust. */
export const onVercel = () => process.env.VERCEL === "1";

/** Vercel's `production`, `preview` or `development`. */
export const vercelEnv = () => text(process.env.VERCEL_ENV);

/** The project's production host, without a scheme. */
export const vercelProductionHost = () => text(process.env.VERCEL_PROJECT_PRODUCTION_URL);

/** This deployment's own host, without a scheme. */
export const vercelHost = () => text(process.env.VERCEL_URL);

/** The port a server off Vercel answers on. */
export const localPort = () => text(process.env.PORT) ?? "5174";

/** Where a process this server starts finds its commands. */
export const commandPath = () => text(process.env.PATH);
