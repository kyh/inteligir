import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";

import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { z } from "zod";

import { createApp } from "./app.ts";
import { createOwnerAuth } from "./auth/owner-auth.ts";
import { openSettings } from "./settings.ts";
import { createAuthenticator } from "./test-support/authenticator.test-utils.ts";
import {
  clientOf,
  COMMAND_PATH,
  FAST,
  LEVEL,
  vaultDirs,
} from "./test-support/vault-dirs.test-utils.ts";
import { createVaultServer } from "./vault-server.ts";

const ORIGIN = "https://vault.example.com";
const SETUP_CODE = "a setup code of some length";
const CALLBACK = "https://assistant.example/callback";

const challengeSchema = z.object({ challenge: z.string() });
const urlSchema = z.object({ url: z.string() });
const tokensSchema = z.object({ access_token: z.string(), refresh_token: z.string() });

const calledSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
    structuredContent: z.record(z.string(), z.json()).optional(),
  }),
});

const listedSchema = z.object({
  result: z.object({ tools: z.array(z.object({ name: z.string() })) }),
});

const statusOf = async (answer: Promise<Response>) => {
  const { status } = await answer;

  return status;
};

const dirs = vaultDirs();
const settings = openSettings(path.join(dirs.dataDir, "settings.db"));
const authDatabase = new DatabaseSync(path.join(dirs.dataDir, "auth.db"));

dirs.script(LEVEL);

const vault = await createVaultServer({
  backupTarget: null,
  client: clientOf(dirs),
  commandPath: COMMAND_PATH,
  dataDir: dirs.dataDir,
  settings,
  syncTimings: FAST,
  vaultRoot: dirs.root,
});

const appWith = async (setupCode: string | null) =>
  createApp({
    appUrl: ORIGIN,
    ownerAuth: await createOwnerAuth({
      appUrl: ORIGIN,
      database: authDatabase,
      settings,
      setupCode,
    }),
    settings,
    vault,
  });

const app = await appWith(SETUP_CODE);

const call = async (
  target: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
  through = app,
) => await through.request(`${ORIGIN}${target}`, init);

const json = (body: z.infer<ReturnType<typeof z.json>>, headers: Record<string, string> = {}) => ({
  body: JSON.stringify(body),
  headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
  method: "POST",
});

const form = (fields: Record<string, string>, headers: Record<string, string> = {}) => ({
  body: new URLSearchParams(fields).toString(),
  headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
  method: "POST",
});

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0] ?? "")
    .join("; ");

const register = async (
  authenticator: ReturnType<typeof createAuthenticator>,
  headers: Record<string, string>,
  through = app,
) => {
  const asked = await call("/api/auth/passkey/generate-register-options", { headers }, through);

  if (!asked.ok) {
    return asked;
  }

  const { challenge } = challengeSchema.parse(await asked.json());
  const cookie = [headers.cookie ?? "", cookiesOf(asked)].filter((held) => held !== "").join("; ");

  return await call(
    "/api/auth/passkey/verify-registration",
    json(
      { createSession: headers.cookie === undefined, response: authenticator.create(challenge) },
      { cookie },
    ),
    through,
  );
};

const signIn = async (
  authenticator: ReturnType<typeof createAuthenticator>,
  oauthQuery?: string,
) => {
  const asked = await call("/api/auth/passkey/generate-authenticate-options");
  const { challenge } = challengeSchema.parse(await asked.json());

  const response = authenticator.get(challenge);

  return await call(
    "/api/auth/passkey/verify-authentication",
    json(oauthQuery === undefined ? { response } : { oauth_query: oauthQuery, response }, {
      cookie: cookiesOf(asked),
    }),
  );
};

const passkey = createAuthenticator(ORIGIN);
let owner = "";

before(async () => {
  const registered = await register(passkey, { "x-setup-code": SETUP_CODE });
  assert.strictEqual(registered.status, 200);
  owner = cookiesOf(registered);
});

after(async () => {
  await vault.stop();
  settings.close();
  authDatabase.close();
});

/** Connects an assistant as the owner would, from the sign-in page to its tokens. */
const connect = async (name: string, allowed: string) => {
  const registered = await call(
    "/api/auth/oauth2/register",
    json({
      client_name: name,
      grant_types: ["authorization_code", "refresh_token"],
      redirect_uris: [CALLBACK],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
  );

  const { client_id: clientId } = z
    .object({ client_id: z.string() })
    .parse(await registered.json());

  const verifier = randomBytes(32).toString("base64url");

  const query = new URLSearchParams({
    client_id: clientId,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    redirect_uri: CALLBACK,
    resource: `${ORIGIN}/mcp`,
    response_type: "code",
    scope: "vault:read vault offline_access",
    state: "state",
  });

  const asked = await call(`/api/auth/oauth2/authorize?${query.toString()}`);
  const signInPage = new URL(asked.headers.get("location") ?? "", ORIGIN);
  assert.strictEqual(signInPage.pathname, "/sign-in");

  const signedIn = await signIn(passkey, signInPage.search.slice(1));
  const { url } = urlSchema.parse(await signedIn.json());
  const consentPage = new URL(url, ORIGIN);
  assert.strictEqual(consentPage.pathname, "/connect/authorize");
  const cookie = cookiesOf(signedIn);
  const shown = await call(`${consentPage.pathname}${consentPage.search}`, { headers: { cookie } });

  const answered = await call(
    "/api/auth/oauth2/consent",
    json({ accept: true, oauth_query: consentPage.search.slice(1), scope: allowed }, { cookie }),
  );

  const back = new URL(urlSchema.parse(await answered.json()).url);

  const traded = await call(
    "/api/auth/oauth2/token",
    form({
      client_id: clientId,
      code: back.searchParams.get("code") ?? "",
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: CALLBACK,
      resource: `${ORIGIN}/mcp`,
    }),
  );

  assert.strictEqual(traded.status, 200);

  return { page: await shown.text(), token: tokensSchema.parse(await traded.json()).access_token };
};

const rpc = async (
  token: string,
  method: string,
  params: Record<string, z.infer<ReturnType<typeof z.json>>> = {},
) =>
  await call(
    "/mcp",
    json(
      { id: 1, jsonrpc: "2.0", method, params },
      { accept: "application/json, text/event-stream", authorization: `Bearer ${token}` },
    ),
  );

const tool = async (
  token: string,
  name: string,
  args: Record<string, z.infer<ReturnType<typeof z.json>>>,
) => {
  const response = await rpc(token, "tools/call", { arguments: args, name });

  return calledSchema.parse(await response.json()).result;
};

const setUpVault = async () => {
  await call(
    "/obsidian/sign-in",
    form(
      { email: "me@example.com", password: "right password" },
      { cookie: owner, origin: ORIGIN },
    ),
  );

  await call(
    "/obsidian/vault",
    form({ password: "", vault: "vault-1" }, { cookie: owner, origin: ORIGIN }),
  );

  await call("/sync/two-way", form({}, { cookie: owner, origin: ORIGIN }));

  await waitFor(
    () => {
      assert.strictEqual(vault.syncStatus().kind, "synced");
    },
    {
      interval: 10,
      timeout: 10_000,
    },
  );
};

describe("getting in", () => {
  it("takes the setup code once, and only the right one", async () => {
    const other = createAuthenticator(ORIGIN);

    for (const code of ["", "wrong", SETUP_CODE]) {
      const refused = await register(other, { "x-setup-code": code });
      assert.strictEqual(refused.status, 401, code);
    }

    assert.strictEqual(await statusOf(call("/setup")), 302);

    const reset = await appWith("a new code, for a lost passkey");
    const wrong = await register(other, { "x-setup-code": SETUP_CODE }, reset);
    assert.strictEqual(wrong.status, 401);
    const right = { "x-setup-code": "a new code, for a lost passkey" };
    assert.strictEqual(await statusOf(register(other, right, reset)), 200);
    assert.strictEqual(await statusOf(signIn(other)), 200);
  });

  it("adds a passkey for a signed-in owner without a code", async () => {
    const second = createAuthenticator(ORIGIN);
    assert.strictEqual(await statusOf(signIn(second)), 401);
    assert.strictEqual(await statusOf(register(second, { cookie: owner })), 200);
    assert.strictEqual(await statusOf(signIn(second)), 200);
  });

  it("shows a stranger nothing", async () => {
    const home = await call("/");
    assert.strictEqual(home.status, 302);
    assert.strictEqual(home.headers.get("location"), "/sign-in");

    const change = await call("/sync/two-way", form({}, { origin: ORIGIN }));
    assert.strictEqual(change.headers.get("location"), "/sign-in");
    assert.strictEqual(vault.mode(), "read-only");

    for (const route of ["POST /sign-up/email", "GET /oauth2/get-clients", "GET /get-session"]) {
      const [method = "", target = ""] = route.split(" ");
      assert.strictEqual(await statusOf(call(`/api/auth${target}`, { method })), 404, route);
    }
  });

  it("refuses the owner's forms from another site", async () => {
    const response = await call(
      "/save-keys",
      form({ name: "Evil" }, { cookie: owner, origin: "https://evil.example" }),
    );

    assert.strictEqual(response.status, 403);
    assert.deepStrictEqual(settings.listSaveKeys(), []);
  });
});

describe("an assistant", () => {
  it("is pointed at the sign-in by a call with no token", async () => {
    const response = await call("/mcp", json({ id: 1, jsonrpc: "2.0", method: "initialize" }));
    assert.strictEqual(response.status, 401);

    const metadata = /resource_metadata="(?<url>[^"]+)"/u.exec(
      response.headers.get("www-authenticate") ?? "",
    )?.groups?.url;

    const resource = await call(new URL(metadata ?? "").pathname);

    assert.partialDeepStrictEqual(await resource.json(), {
      authorization_servers: [`${ORIGIN}/api/auth`],
      resource: `${ORIGIN}/mcp`,
    });

    const server = await call("/.well-known/oauth-authorization-server/api/auth");

    assert.partialDeepStrictEqual(await server.json(), {
      issuer: `${ORIGIN}/api/auth`,
      registration_endpoint: `${ORIGIN}/api/auth/oauth2/register`,
      token_endpoint: `${ORIGIN}/api/auth/oauth2/token`,
    });
  });

  it("reads and changes notes once the owner lets it, until it is disconnected", async () => {
    await setUpVault();
    dirs.write("Garden.md", "soil\n");
    const { page, token } = await connect("Claude <b>", "vault:read vault offline_access");
    assert.match(page, /Let Claude &lt;b&gt; into your vault\?/u);
    assert.match(page, /<strong>assistant\.example<\/strong>/u);

    const read = await tool(token, "read_note", { path: "Garden.md" });
    assert.partialDeepStrictEqual(read.structuredContent, { text: "soil\n" });

    const edited = await tool(token, "edit_note", {
      edits: [{ newText: "clay", oldText: "soil" }],
      path: "Garden.md",
      version: read.structuredContent?.version ?? "",
    });

    assert.notStrictEqual(edited.isError, true);
    assert.strictEqual(dirs.read("Garden.md"), "clay\n");

    const stale = await tool(token, "edit_note", {
      edits: [{ newText: "sand", oldText: "clay" }],
      path: "Garden.md",
      version: read.structuredContent?.version ?? "",
    });

    assert.strictEqual(stale.isError, true);
    assert.match(stale.content[0]?.text ?? "", /changed since you read it/u);

    const escape = await tool(token, "read_note", { path: "../settings.db" });
    assert.strictEqual(escape.isError, true);

    const home = await call("/", { headers: { cookie: owner } });
    const id = /name="id" value="(?<id>[^"]+)"/u.exec(await home.text())?.groups?.id ?? "";
    await call("/assistants/disconnect", form({ id }, { cookie: owner, origin: ORIGIN }));

    assert.strictEqual(await statusOf(rpc(token, "tools/list")), 401);
  });

  it("is given only the tools that read when that is all the owner allows", async () => {
    const { token } = await connect("Reader", "vault:read offline_access");
    const answer = await rpc(token, "tools/list");
    const listed = listedSchema.parse(await answer.json());

    assert.deepStrictEqual(listed.result.tools.map(({ name }) => name).toSorted(), [
      "list_notes",
      "list_versions",
      "read_note",
      "read_sync_status",
      "read_version",
      "search_notes",
    ]);
  });

  it("gets nowhere with a made-up token, or the owner's own session", async () => {
    assert.strictEqual(await statusOf(rpc("vault_forged", "tools/list")), 401);

    const withCookie = await call(
      "/mcp",
      json({ id: 1, jsonrpc: "2.0", method: "tools/list" }, { cookie: owner }),
    );

    assert.strictEqual(withCookie.status, 401);
  });
});

describe("the door pages are saved through", () => {
  const page = { article: "Text.", title: "Soil", url: "https://example.com/soil" };

  it("takes a page with a key, and nothing without one", async () => {
    await setUpVault();
    assert.strictEqual(await statusOf(call("/save", json(page))), 401);

    const made = await call(
      "/save-keys",
      form({ name: "Extension" }, { cookie: owner, origin: ORIGIN }),
    );

    const key = /<code>(?<key>save_[^<]+)<\/code>/u.exec(await made.text())?.groups?.key ?? "";
    const authorization = `Bearer ${key}`;
    const saved = await call("/save", json(page, { authorization }));

    assert.strictEqual(saved.status, 201);
    assert.deepStrictEqual(await saved.json(), { created: true, path: "Bookmarks/Soil.md" });
    assert.strictEqual(await statusOf(call("/save", json(page, { authorization }))), 200);

    const bad = await call("/save", json({ url: "file:///etc/passwd" }, { authorization }));
    assert.strictEqual(bad.status, 400);

    // A key saves pages. It is no way to read the vault.
    assert.strictEqual(await statusOf(rpc(key, "tools/list")), 401);

    const [held] = settings.listSaveKeys();

    await call(
      "/save-keys/delete",
      form({ id: held?.id ?? "" }, { cookie: owner, origin: ORIGIN }),
    );

    assert.strictEqual(await statusOf(call("/save", json(page, { authorization }))), 401);
  });
});
