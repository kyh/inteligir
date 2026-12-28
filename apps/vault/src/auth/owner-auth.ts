import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { oauthProvider } from "@better-auth/oauth-provider";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { createHash, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import type { Settings } from "../settings.ts";

export const CONNECTOR_PATH = "/mcp";
export const SIGN_IN_PATH = "/sign-in";
export const CONSENT_PATH = "/connect/authorize";
export const AUTH_PATH = "/api/auth";

export const SCOPES = ["vault:read", "vault"] as const;

export type Scope = (typeof SCOPES)[number];

export const TOKEN_PREFIX = "vault_";

const SETUP_CODE_HEADER = "x-setup-code";

const DAY_SECONDS = 86_400;

/** The one account. better-auth wants an address, and `.invalid` never reaches a mailbox. */
const OWNER = { email: "owner@vault.invalid", name: "Owner" };

export const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");

const sameSecret = (given: string, expected: string) =>
  timingSafeEqual(Buffer.from(hashToken(given)), Buffer.from(hashToken(expected)));

const refuseSetup = () =>
  APIError.from("UNAUTHORIZED", {
    code: "SETUP_CODE_REFUSED",
    message: "That setup code is wrong, or it was already used.",
  });

/**
 * One owner, who signs in with a passkey, and the OAuth server Claude connects through. There is no
 * other way in: no password, no mailed code, and nobody can sign up.
 */
export const createOwnerAuth = async ({
  appUrl,
  database,
  settings,
  setupCode,
}: {
  appUrl: string;
  database: DatabaseSync;
  settings: Settings;
  setupCode: string | null;
}) => {
  const resource = `${appUrl}${CONNECTOR_PATH}`;

  const setupOpen = () => setupCode !== null && !settings.setupCodeUsed(setupCode);

  const options = {
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },
    appName: "Vault",
    baseURL: appUrl,
    basePath: AUTH_PATH,
    database,
    // Its warnings are about SQLite holding lists as text, on every start.
    logger: { level: "error" },
    plugins: [
      passkey({
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        registration: {
          afterVerification: async ({ ctx, user }) => {
            // Added from a signed-in page, which needs no code.
            if (ctx.context.session !== null) {
              return;
            }

            if (setupCode === null || !setupOpen()) {
              throw refuseSetup();
            }

            settings.useSetupCode(setupCode);

            const { internalAdapter } = ctx.context;

            if ((await internalAdapter.findUserById(user.id)) === null) {
              const made = await internalAdapter.createUser(
                { ...OWNER, emailVerified: true },
                { method: "passkey" },
              );

              return { userId: made.id };
            }

            return { userId: user.id };
          },
          requireSession: false,
          resolveUser: async ({ ctx }) => {
            const given = ctx.headers?.get(SETUP_CODE_HEADER) ?? "";

            if (setupCode === null || !setupOpen() || !sameSecret(given, setupCode)) {
              throw refuseSetup();
            }

            const owner = await ctx.context.internalAdapter.findUserByEmail(OWNER.email);

            return { displayName: OWNER.name, id: owner?.user.id ?? "new-owner", name: OWNER.name };
          },
        },
        rpID: new URL(appUrl).hostname,
        rpName: "Vault",
      }),
      oauthProvider({
        accessTokenExpiresIn: 3600,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        clientRegistrationDefaultResources: [resource],
        clientRegistrationRequirePKCE: true,
        consentPage: CONSENT_PATH,
        disableJwtPlugin: true,
        grantTypes: ["authorization_code", "refresh_token"],
        loginPage: SIGN_IN_PATH,
        prefix: { opaqueAccessToken: TOKEN_PREFIX },
        rateLimit: { register: { max: 10, window: 3600 }, token: { max: 60, window: 60 } },
        refreshTokenExpiresIn: 30 * DAY_SECONDS,
        resources: [resource],
        scopes: [...SCOPES, "offline_access"],
        storeTokens: { hash: hashToken },
      }),
      cimd({ fetchClientMetadataResource }),
    ],
    rateLimit: { enabled: true, max: 60, storage: "memory", window: 60 },
    secret: settings.authSecret(),
    session: { expiresIn: 30 * DAY_SECONDS, updateAge: DAY_SECONDS },
    telemetry: { enabled: false },
  } satisfies BetterAuthOptions;

  const { runMigrations } = await getMigrations(options);
  await runMigrations();

  return { auth: betterAuth(options), resource, setupOpen };
};

export type OwnerAuth = Awaited<ReturnType<typeof createOwnerAuth>>;
