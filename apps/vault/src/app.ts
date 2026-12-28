import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";

import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { Hono } from "hono";
import type { Context } from "hono";
import type { BodyData } from "hono/utils/body";
import { bodyLimit } from "hono/body-limit";
import { defineMiddleware } from "hono/handler";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { z } from "zod";

import { createAssistants } from "./auth/assistants.ts";
import {
  AUTH_PATH,
  CONNECTOR_PATH,
  CONSENT_PATH,
  SCOPES,
  SIGN_IN_PATH,
} from "./auth/owner-auth.ts";
import type { OwnerAuth } from "./auth/owner-auth.ts";
import { createConnector } from "./mcp/connector.ts";
import { RefusalError } from "./refusal-error.ts";
import { createSaveDoor } from "./save/save-door.ts";
import type { Settings } from "./settings.ts";
import type { VaultServer } from "./vault-server.ts";
import { consentPage, homePage, setupPage, signInPage } from "./web/pages.ts";
import type { HomeNotice } from "./web/pages.ts";

const SAVE_MAX_BYTES = 5 * 1024 * 1024;

/** What the pages here and an assistant call. Everything else better-auth serves stays shut. */
const AUTH_ROUTES: ReadonlySet<string> = new Set([
  "GET /oauth2/authorize",
  "GET /passkey/generate-authenticate-options",
  "GET /passkey/generate-register-options",
  "POST /oauth2/consent",
  "POST /oauth2/register",
  "POST /oauth2/revoke",
  "POST /oauth2/token",
  "POST /passkey/verify-authentication",
  "POST /passkey/verify-registration",
]);

const DISCOVERY_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, max-age=3600",
};

const STYLE = fs.readFileSync(new URL("web/style.css", import.meta.url), "utf-8");

const SCRIPT = stripTypeScriptTypes(
  fs.readFileSync(new URL("page/passkey-page.ts", import.meta.url), "utf-8"),
);

const text = z.string().default("");

const signInForm = z.object({ code: text, email: z.string(), password: z.string() });
const vaultForm = z.object({ password: text, vault: z.string() });
const idForm = z.object({ id: z.string() });
const nameForm = z.object({ name: z.string().trim().min(1).max(60) });

/** Every door of the server, on one address. */
export const createApp = ({
  appUrl,
  ownerAuth,
  settings,
  vault,
}: {
  appUrl: string;
  ownerAuth: OwnerAuth;
  settings: Settings;
  vault: VaultServer;
}) => {
  const { auth, resource, setupOpen } = ownerAuth;
  const assistants = createAssistants({ auth, resource });
  const connector = createConnector({ appUrl, assistants, auth, resource, vault });
  const save = createSaveDoor({ settings, vault });
  const authServerMetadata = oauthProviderAuthServerMetadata(auth, { headers: DISCOVERY_HEADERS });

  const signedIn = async (context: Context) =>
    (await auth.api.getSession({ headers: context.req.raw.headers })) !== null;

  const home = async (context: Context, notice: HomeNotice = {}) => {
    context.header("cache-control", "no-store");
    const page = await homePage({ assistants, connectorUrl: resource, notice, settings, vault });

    return context.html(page.markup);
  };

  const app = new Hono();

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        baseUri: ["'none'"],
        connectSrc: ["'self'"],
        defaultSrc: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
      },
      referrerPolicy: "no-referrer",
    }),
  );

  // oxlint-disable-next-line promise/prefer-await-to-callbacks -- Hono takes its error handler as a callback
  app.onError((error, context) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }

    // A message may quote a note's name or an address, so the host's log gets only the class.
    console.error("[server] a request failed", { name: error.name, path: context.req.path });

    return context.text("Something went wrong. Try again.", 500);
  });

  app.get("/health", (context) => context.text("ok"));

  app.get("/style.css", (context) =>
    context.body(STYLE, 200, { "content-type": "text/css; charset=utf-8" }),
  );

  app.get("/passkey-page.js", (context) =>
    context.body(SCRIPT, 200, { "content-type": "text/javascript; charset=utf-8" }),
  );

  app.get(
    `/.well-known/oauth-authorization-server${AUTH_PATH}`,
    async (context) => await authServerMetadata(context.req.raw),
  );

  app.get(`/.well-known/oauth-protected-resource${CONNECTOR_PATH}`, (context) =>
    context.json(
      {
        authorization_servers: [`${appUrl}${AUTH_PATH}`],
        bearer_methods_supported: ["header"],
        resource,
        resource_name: "Obsidian vault",
        scopes_supported: [...SCOPES, "offline_access"],
      },
      200,
      DISCOVERY_HEADERS,
    ),
  );

  app.all(CONNECTOR_PATH, async (context) => await connector(context.req.raw));

  app.post(
    "/save",
    bodyLimit({
      maxSize: SAVE_MAX_BYTES,
      onError: (context) => context.json({ error: "That page is too large." }, 413),
    }),
    async (context) => await save(context.req.raw),
  );

  app.on(["GET", "POST"], `${AUTH_PATH}/*`, async (context) => {
    const route = `${context.req.method} ${context.req.path.slice(AUTH_PATH.length)}`;

    return AUTH_ROUTES.has(route) ? await auth.handler(context.req.raw) : await context.notFound();
  });

  app.get("/setup", (context) =>
    setupOpen() ? context.html(setupPage().markup) : context.redirect("/"),
  );

  app.get(SIGN_IN_PATH, (context) => {
    const connecting = context.req.query("sig") !== undefined;

    return context.html(signInPage({ connecting, setupOpen: setupOpen() }).markup);
  });

  app.get(CONSENT_PATH, async (context) => {
    const { search } = new URL(context.req.url);

    if (!(await signedIn(context))) {
      return context.redirect(`${SIGN_IN_PATH}${search}`);
    }

    const request = await assistants.readConsentRequest(search.slice(1));

    return context.html(consentPage(request).markup);
  });

  const owner = defineMiddleware(async (context, showPage) => {
    if (await signedIn(context)) {
      await showPage();

      return;
    }

    return context.redirect(SIGN_IN_PATH);
  });

  app.get("/", owner, async (context) => await home(context));

  /** A form on the home page: done, and back to the page, or back with why not. */
  const act = (
    path: string,
    action: (form: BodyData, context: Context) => HomeNotice | Promise<HomeNotice | null> | null,
  ) => {
    app.post(path, csrf({ origin: appUrl }), owner, async (context) => {
      try {
        const notice = await action(await context.req.parseBody(), context);

        return notice === null ? context.redirect("/", 303) : await home(context, notice);
      } catch (error) {
        if (error instanceof RefusalError || error instanceof z.ZodError) {
          return await home(context, {
            message: error instanceof RefusalError ? error.message : "Fill in every field.",
          });
        }

        throw error;
      }
    });
  };

  act("/obsidian/sign-in", async (form) => {
    const { code, email, password } = signInForm.parse(form);
    const answer = await vault.setup.signIn(email, password, code);

    if (answer.kind === "signed-in") {
      return null;
    }

    return answer.kind === "needs-code"
      ? {
          email,
          message: "Type your password again, with your two-factor code.",
          needsCode: true,
        }
      : { email, message: answer.message };
  });

  act("/obsidian/vault", async (form) => {
    const { password, vault: vaultId } = vaultForm.parse(form);
    await vault.setup.chooseVault(vaultId, password);

    return null;
  });

  act("/sync/two-way", async () => {
    await vault.setMode("two-way");

    return null;
  });

  act("/sync/read-only", async () => {
    await vault.setMode("read-only");

    return null;
  });

  act("/sync/resume", async () => {
    await vault.resume();

    return null;
  });

  act("/sync/download-again", async () => {
    await vault.downloadAgain();

    return null;
  });

  act("/assistants/disconnect", async (form) => {
    await assistants.disconnect(idForm.parse(form).id);

    return null;
  });

  act("/save-keys", (form) => ({ madeKey: settings.createSaveKey(nameForm.parse(form).name) }));

  act("/save-keys/delete", (form) => {
    settings.deleteSaveKey(idForm.parse(form).id);

    return null;
  });

  act("/sign-out", async (_form, context) => {
    const { headers } = await auth.api.signOut({
      headers: context.req.raw.headers,
      returnHeaders: true,
    });

    for (const cookie of headers.getSetCookie()) {
      context.header("set-cookie", cookie, { append: true });
    }

    return null;
  });

  return app;
};
