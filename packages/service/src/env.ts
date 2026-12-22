import { parseReleaseVersion } from "@repo/contract/client-build";
import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();

    return trimmed === "" ? undefined : trimmed;
  });

const flag = z.stringbool({ case: "sensitive", falsy: ["false"], truthy: ["true"] }).default(false);

const origin = optionalText.pipe(
  z
    .url({ protocol: /^https?$/u })
    .transform((url) => new URL(url).origin)
    .optional(),
);

const postgresUrl = optionalText.pipe(z.url({ protocol: /^postgres(?:ql)?$/u }).optional());

const buildFloor = (fallback: string) =>
  optionalText.transform((text, context) => {
    const spelled = text ?? fallback;
    const version = parseReleaseVersion(spelled);

    if (version === null) {
      context.addIssue({
        code: "custom",
        message: `MIN_CLIENT_BUILD must be a release version like ${fallback}, not "${spelled}"`,
      });

      return z.NEVER;
    }

    return version;
  });

const byteCount = (fallback: number) =>
  optionalText
    .pipe(
      z
        .string()
        .regex(/^[1-9]\d*$/u, "a whole number of bytes past zero")
        .transform(Number)
        .pipe(z.int())
        .optional(),
    )
    .transform((bytes) => bytes ?? fallback);

const GIB = 1024 ** 3;

const envSchema = z
  .object({
    AGENT_MOCK_MODEL: flag,

    AI_GATEWAY_API_KEY: optionalText,

    APP_URL: origin,

    BETTER_AUTH_SECRET: optionalText,

    BLOB_READ_WRITE_TOKEN: optionalText,

    CLAUDE_CLIENT_ID: optionalText,

    CLAUDE_CLIENT_SECRET: optionalText,

    CRON_SECRET: optionalText,

    EMAIL_FROM: optionalText,

    // WARNING: `log` writes a live sign-in code to the server's log, which production's must never hold
    EMAIL_MODE: optionalText.pipe(z.enum(["resend", "log", "off"]).optional()),

    FILE_STORE_DIR: optionalText.transform((dir) => dir ?? ".data/files"),

    WORKSPACE_STORAGE_CAP_BYTES: byteCount(GIB),

    // WARNING: the next release sets this to its own version. Since 0.8.0 the workspace's calls were
    // renamed and reshaped, so a 0.8.0 phone or extension can't read what they answer.
    MIN_CLIENT_BUILD: buildFloor("0.8.0"),

    POSTGRES_URL: postgresUrl,

    RATE_LIMIT_DISABLED: flag,

    RESEND_API_KEY: optionalText,

    // Supabase Realtime carries "your workspace moved" notices to open devices; unset, devices
    // learn of changes on focus and once a minute instead.
    SUPABASE_PUBLISHABLE_KEY: optionalText,

    SUPABASE_SECRET_KEY: optionalText,

    SUPABASE_URL: optionalText
      .pipe(z.url().optional())
      .transform((url) => (url === undefined ? undefined : new URL(url).origin)),
  })
  .superRefine((env, context) => {
    const live = [env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, env.SUPABASE_SECRET_KEY];

    if (live.some((value) => value !== undefined) && live.some((value) => value === undefined)) {
      context.addIssue({
        code: "custom",
        message:
          "live notices need SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY together",
        path: ["SUPABASE_URL"],
      });
    }

    if (env.EMAIL_MODE !== "resend") {
      return;
    }

    if (env.RESEND_API_KEY === undefined) {
      context.addIssue({
        code: "custom",
        message: "EMAIL_MODE=resend sends through Resend, so it needs RESEND_API_KEY",
        path: ["RESEND_API_KEY"],
      });
    }

    if (env.EMAIL_FROM === undefined) {
      context.addIssue({
        code: "custom",
        message: "EMAIL_MODE=resend sends from EMAIL_FROM, so it needs one",
        path: ["EMAIL_FROM"],
      });
    }
  });

export const ENV_KEYS = envSchema.keyof().options;

export const parseEnv = (source: NodeJS.ProcessEnv) => {
  const parsed = envSchema.parse(source);

  if (parsed.AGENT_MOCK_MODEL && source.VERCEL === "1") {
    throw new Error(
      "AGENT_MOCK_MODEL is for local runs: a deployment's agent answers with its model",
    );
  }

  return parsed;
};

export const env = parseEnv(process.env);
