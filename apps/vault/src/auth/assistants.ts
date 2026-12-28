import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { getConfirmationJkt } from "better-auth/oauth2";
import { z } from "zod";

import type { OwnerAuth, Scope } from "./owner-auth.ts";
import { hashToken, SCOPES, TOKEN_PREFIX } from "./owner-auth.ts";

const NAME_MAX_LENGTH = 60;
const LIST_MAX = 100;

const clientSchema = z.object({
  clientDiscoveryId: z.string().nullish(),
  clientId: z.string(),
  disabled: z.boolean().nullish(),
  name: z.string().nullish(),
});

const consentSchema = z.object({
  clientId: z.string(),
  createdAt: z.date().nullish(),
  id: z.string(),
  scopes: z.array(z.string()),
});

const accessTokenSchema = z.object({
  clientId: z.string(),
  confirmation: z.unknown(),
  expiresAt: z.date().nullish(),
  resources: z.array(z.string()).nullish(),
  revoked: z.date().nullish(),
  scopes: z.array(z.string()),
  userId: z.string().nullish(),
});

const confirmationSchema = z.record(z.string(), z.unknown()).nullish().catch(null);

interface Assistant {
  /** What the assistant calls itself. Nothing checks it, unless its domain vouches for it. */
  readonly name: string;
  readonly verifiedDomain: string | null;
}

export type Authenticated =
  | {
      readonly ok: true;
      readonly assistant: Assistant;
      readonly dpopKey: string | null;
      readonly scopes: readonly Scope[];
    }
  | { readonly ok: false; readonly message: string };

export type ConsentRequest =
  | {
      readonly kind: "ask";
      readonly assistant: Assistant;
      readonly offlineAccess: boolean;
      readonly redirectTo: string;
      readonly scopes: readonly Scope[];
    }
  | { readonly kind: "refused"; readonly sentence: string };

const START_AGAIN = "This link expired. Start connecting again from your assistant.";

const scopesOf = (granted: readonly string[]) => SCOPES.filter((scope) => granted.includes(scope));

const assistantOf = (client: z.infer<typeof clientSchema>) => {
  const verifiedDomain =
    client.clientDiscoveryId === "cimd" ? (URL.parse(client.clientId)?.host ?? null) : null;

  const claimed = (client.name ?? "").trim().slice(0, NAME_MAX_LENGTH);

  return {
    name: claimed === "" ? (verifiedDomain ?? "An assistant") : claimed,
    verifiedDomain,
  } satisfies Assistant;
};

const refuse = (message: string) => ({ message, ok: false }) satisfies Authenticated;

/** The assistants the owner let in: whose token this is, who they are, and how to put one out. */
export const createAssistants = ({ auth, resource }: Pick<OwnerAuth, "auth" | "resource">) => {
  const adapterOf = async () => {
    const { adapter } = await auth.$context;

    return adapter;
  };

  const findClient = async (clientId: string) => {
    const adapter = await adapterOf();

    const found = await adapter.findOne({
      model: "oauthClient",
      where: [{ field: "clientId", value: clientId }],
    });

    return found === null ? null : clientSchema.parse(found);
  };

  const listConsents = async () => {
    const adapter = await adapterOf();

    return z
      .array(consentSchema)
      .parse(await adapter.findMany({ limit: LIST_MAX, model: "oauthConsent" }));
  };

  return {
    async authenticate(token: string): Promise<Authenticated> {
      const adapter = await adapterOf();

      const row = token.startsWith(TOKEN_PREFIX)
        ? await adapter.findOne({
            model: "oauthAccessToken",
            where: [{ field: "token", value: hashToken(token.slice(TOKEN_PREFIX.length)) }],
          })
        : null;

      if (row === null) {
        return refuse("That isn't an access token for this vault.");
      }

      const presented = accessTokenSchema.parse(row);
      const expires = presented.expiresAt?.getTime() ?? 0;

      if ((presented.revoked ?? null) !== null || expires <= Date.now()) {
        return refuse("This access token has expired or was revoked.");
      }

      if (presented.resources?.includes(resource) !== true) {
        return refuse("This access token isn't for this vault.");
      }

      const consents = await listConsents();
      const consent = consents.find(({ clientId }) => clientId === presented.clientId);
      const client = await findClient(presented.clientId);

      if (consent === undefined || client === null || client.disabled === true) {
        return refuse("This assistant was disconnected. Connect it again.");
      }

      const scopes = scopesOf(presented.scopes.filter((scope) => consent.scopes.includes(scope)));

      if (scopes.length === 0) {
        return refuse("This assistant's connection reaches nothing here. Connect it again.");
      }

      return {
        assistant: assistantOf(client),
        dpopKey: getConfirmationJkt(confirmationSchema.parse(presented.confirmation)) ?? null,
        ok: true,
        scopes,
      };
    },

    async disconnect(consentId: string) {
      const adapter = await adapterOf();
      const consents = await listConsents();
      const consent = consents.find(({ id }) => id === consentId);

      if (consent === undefined) {
        return;
      }

      const where = [{ field: "clientId", value: consent.clientId }];
      await adapter.deleteMany({ model: "oauthConsent", where });
      await adapter.deleteMany({ model: "oauthAccessToken", where });
      await adapter.deleteMany({ model: "oauthRefreshToken", where });
    },

    async list() {
      const consents = await listConsents();

      return await Promise.all(
        consents.map(async ({ clientId, createdAt, id, scopes }) => {
          const client = await findClient(clientId);

          return {
            changes: scopes.includes("vault"),
            connectedAt: createdAt ?? null,
            id,
            name: client === null ? "An assistant" : assistantOf(client).name,
          };
        }),
      );
    },

    /** What the consent page asks about, read from the query the OAuth server signed. */
    async readConsentRequest(query: string): Promise<ConsentRequest> {
      const { secret } = await auth.$context;
      const params = new URLSearchParams(query);
      const redirectUri = URL.parse(params.get("redirect_uri") ?? "");
      const signed = await verifyOAuthQueryParams(query, secret);
      const client = signed ? await findClient(params.get("client_id") ?? "") : null;

      if (client === null || client.disabled === true || redirectUri === null) {
        return { kind: "refused", sentence: START_AGAIN };
      }

      const requested = (params.get("scope") ?? "").split(" ");
      const scopes = scopesOf(requested);

      if (scopes.length === 0) {
        return { kind: "refused", sentence: "This assistant asked for nothing in the vault." };
      }

      return {
        assistant: assistantOf(client),
        kind: "ask",
        offlineAccess: requested.includes("offline_access"),
        redirectTo: redirectUri.host === "" ? redirectUri.protocol : redirectUri.host,
        scopes,
      };
    },
  };
};

export type Assistants = ReturnType<typeof createAssistants>;
