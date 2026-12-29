import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { oauthProvider } from "@better-auth/oauth-provider";
import { CONNECT_PATH, LOGIN_PATH } from "@repo/contract/paths";

import { CONNECTOR, hashOAuthToken, OAUTH_TOKEN_PREFIX } from "./connector-token.ts";

const DAY_SECONDS = 86_400;

const HOUR_SECONDS = 3600;

export const oauthPlugins = () =>
  [
    oauthProvider({
      accessTokenExpiresIn: HOUR_SECONDS,
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      clientRegistrationDefaultResources: [CONNECTOR.url],
      clientRegistrationRequirePKCE: true,
      consentPage: CONNECT_PATH,
      disableJwtPlugin: true,
      grantTypes: ["authorization_code", "refresh_token"],
      loginPage: LOGIN_PATH,
      prefix: { opaqueAccessToken: OAUTH_TOKEN_PREFIX },
      rateLimit: {
        register: { max: 10, window: HOUR_SECONDS },
        token: { max: 60, window: 60 },
      },
      refreshTokenExpiresIn: 30 * DAY_SECONDS,
      resources: [CONNECTOR.url],
      scopes: [...CONNECTOR.scopes],
      storeTokens: { hash: (token) => hashOAuthToken(token) },
    }),
    cimd({ fetchClientMetadataResource }),
  ] as const;
